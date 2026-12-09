import { randomUUID } from 'node:crypto'
import type { Page } from '@playwright/test'
import { registerThroughUi } from '@tests/e2e/support/accounts'
import {
  expect,
  expectNoAccessibilityViolations,
  newVisitorContext,
  test,
} from '@tests/e2e/support/fixtures'
import { seedMember } from '@tests/support/seed-family'
import { seedTree } from '@tests/support/seed-trees'

const trail = (page: Page) => page.getByRole('navigation', { name: 'Fil d’Ariane' })

async function seedPublicTree(page: Page) {
  const name = `Famille Zb${randomUUID().slice(0, 8)}`
  const owner = await registerThroughUi(page)
  const treeId = await seedTree({ ownerEmail: owner.email, name, visibility: 'PUBLIC' })
  const memberId = await seedMember(treeId, { firstName: 'Awa', lastName: 'Diallo' })
  return { name, treeId, memberId }
}

test('a public tree reached through the exploration leads back to it, signed in or not', async ({
  page,
  browser,
}) => {
  const { name } = await seedPublicTree(page)

  const visitorContext = await newVisitorContext(browser)
  const visitor = await visitorContext.newPage()
  const strangerContext = await newVisitorContext(browser)
  const stranger = await strangerContext.newPage()
  await registerThroughUi(stranger)
  for (const reader of [visitor, stranger]) {
    await reader.goto(`/explore?q=${encodeURIComponent(name)}`)
    await reader.getByRole('link', { name }).click()

    await expect(trail(reader).getByRole('heading', { level: 1, name })).toBeVisible()
    await expectNoAccessibilityViolations(reader)
    await trail(reader).getByRole('link', { name: 'Explorer' }).click()
    await expect(reader).toHaveURL(/\/explore$/)
  }
  await Promise.all([visitorContext.close(), strangerContext.close()])
})

test('the owner finds the tree under their own trees, and a member page under its tree', async ({
  page,
}) => {
  const { name, treeId, memberId } = await seedPublicTree(page)

  await page.goto(`/tree/${treeId}`)
  await expect(trail(page).getByRole('link', { name: 'Mes arbres' })).toHaveAttribute(
    'href',
    '/dashboard',
  )

  await page.goto(`/tree/${treeId}/member/${memberId}`)
  await expect(trail(page).getByRole('listitem')).toHaveText([
    'Mes arbres/',
    `${name}/`,
    'Awa Diallo',
  ])
  await expect(trail(page).locator('[aria-current="page"]')).toHaveText('Awa Diallo')
  await expectNoAccessibilityViolations(page)
  await trail(page).getByRole('link', { name }).click()
  await expect(page).toHaveURL(new RegExp(`/tree/${treeId}$`))
})

test('a public member page tells search engines its place under the exploration', async ({
  page,
  browser,
}) => {
  const { name, treeId, memberId } = await seedPublicTree(page)
  const visitorContext = await newVisitorContext(browser)
  const visitor = await visitorContext.newPage()

  await visitor.goto(`/tree/${treeId}/member/${memberId}`)
  const data = JSON.parse(
    (await visitor.locator('script[type="application/ld+json"]').textContent()) ?? '{}',
  )

  expect(data.itemListElement.map((step: { name: string }) => step.name)).toEqual([
    'Explorer',
    name,
    'Awa Diallo',
  ])
  await visitorContext.close()
})
