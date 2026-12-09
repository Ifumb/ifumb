import { randomUUID } from 'node:crypto'
import type { APIRequestContext, Page } from '@playwright/test'
import { registerThroughUi } from '@tests/e2e/support/accounts'
import { expect, newVisitorContext, test } from '@tests/e2e/support/fixtures'
import { seedMember } from '@tests/support/seed-family'
import { seedTree } from '@tests/support/seed-trees'

const PNG = 'image/png'

const metaContent = (page: Page, key: string) =>
  page.locator(`meta[property="${key}"], meta[name="${key}"]`).first().getAttribute('content')

async function imageAt(request: APIRequestContext, url: string) {
  const response = await request.get(url)
  return {
    status: response.status(),
    type: response.headers()['content-type'],
    body: await response.body(),
  }
}

test('the home page offers a large share card, its icons and its structured data', async ({
  page,
  request,
}) => {
  await page.goto('/')

  const card = await metaContent(page, 'og:image')
  const [title, twitterCard, siteName] = await Promise.all([
    metaContent(page, 'og:title'),
    metaContent(page, 'twitter:card'),
    metaContent(page, 'og:site_name'),
  ])
  expect([title, twitterCard, siteName]).toEqual([
    'Votre histoire familiale, à transmettre · IFUMB',
    'summary_large_image',
    'IFUMB',
  ])
  expect(card).toMatch(/^https?:\/\/.+\/opengraph-image/)
  const image = await imageAt(request, new URL(card ?? '').pathname)
  expect([image.status, image.type]).toEqual([200, PNG])

  const structured = JSON.parse(
    (await page.locator('script[type="application/ld+json"]').textContent()) ?? '{}',
  )
  expect(structured['@graph'].map((node: { '@type': string }) => node['@type'])).toEqual([
    'Organization',
    'WebSite',
  ])
})

test('the site serves its icons and its web app manifest', async ({ request }) => {
  const responses = await Promise.all(
    ['/icon/small', '/icon/large', '/apple-icon', '/favicon.ico'].map((path) =>
      imageAt(request, path),
    ),
  )
  const manifest = await (await request.get('/manifest.webmanifest')).json()

  expect(responses.map(({ status, type }) => [status, type])).toEqual(
    Array.from({ length: 4 }, () => [200, PNG]),
  )
  expect([manifest.short_name, manifest.icons.length]).toEqual(['IFUMB', 3])
})

test('a public tree is shared with its own card and listed in the sitemap; a private one is not', async ({
  page,
  browser,
  request,
}) => {
  const token = `Zs${randomUUID().slice(0, 8)}`
  const owner = await registerThroughUi(page)
  const publicTree = await seedTree({
    ownerEmail: owner.email,
    name: `Famille ${token}`,
    visibility: 'PUBLIC',
  })
  const privateTree = await seedTree({
    ownerEmail: owner.email,
    name: `Secret ${token}`,
    visibility: 'PRIVATE',
  })
  const member = await seedMember(publicTree, { firstName: 'Awa', tribe: 'Fang' })

  const visitorContext = await newVisitorContext(browser)
  const visitor = await visitorContext.newPage()
  await visitor.goto(`/tree/${publicTree}`)
  const [description, canonical, card] = await Promise.all([
    metaContent(visitor, 'description'),
    visitor.locator('link[rel="canonical"]').getAttribute('href'),
    metaContent(visitor, 'og:image'),
  ])
  expect(description).toBe(`Arbre généalogique Famille ${token} sur IFUMB : 1 membre.`)
  expect(canonical).toMatch(new RegExp(`/tree/${publicTree}$`))
  expect(card).toContain(`/tree/${publicTree}/opengraph-image`)

  const publicCard = await imageAt(request, new URL(card ?? '').pathname)
  const privateCard = await imageAt(request, `/tree/${privateTree}/opengraph-image`)
  const siteCard = await imageAt(request, '/opengraph-image')
  expect([publicCard.status, publicCard.type, privateCard.status]).toEqual([200, PNG, 200])
  // The private tree falls back to the site card, which names nothing.
  expect([privateCard.body.equals(siteCard.body), publicCard.body.equals(siteCard.body)]).toEqual([
    true,
    false,
  ])

  const sitemap = await (await request.get('/sitemap.xml')).text()
  expect([
    sitemap.includes(`/tree/${publicTree}</loc>`),
    sitemap.includes(`/tree/${publicTree}/member/${member}</loc>`),
    sitemap.includes(privateTree),
  ]).toEqual([true, true, false])
  await visitorContext.close()
})
