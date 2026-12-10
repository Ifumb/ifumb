import type { Page } from '@playwright/test'
import { registerThroughUi } from '@tests/e2e/support/accounts'
import {
  expect,
  expectNoAccessibilityViolations,
  newVisitorContext,
  test,
} from '@tests/e2e/support/fixtures'
import { seedMember, seedUnion } from '@tests/support/seed-family'
import { seedTree } from '@tests/support/seed-trees'

const PHONES = [
  { width: 360, height: 780 },
  { width: 412, height: 915 },
] as const
const MAX_PHONE_HEADER_PX = 60
const MIN_TOUCH_PX = 44
const OWNER_ACTIONS = [
  'Modifier l’arbre',
  'Public',
  'Inviter',
  'Collaborateurs',
  'Copier le lien public',
  'Journal de l’arbre',
]

async function seedPublicTree(page: Page) {
  const owner = await registerThroughUi(page)
  const treeId = await seedTree({
    ownerEmail: owner.email,
    name: 'Famille Diallo de Conakry',
    visibility: 'PUBLIC',
  })
  await seedMember(treeId, { firstName: 'Awa', lastName: 'Diallo' })
  await seedMember(treeId, { firstName: 'Moussa', lastName: 'Diallo' })
  return treeId
}

/** The graph spans the whole width below a one-line header: nothing else eats into it. */
async function expectGraphTakesTheScreen(page: Page, width: number) {
  const header = (await page.locator('.tree-header').boundingBox())!
  expect(header.height).toBeLessThanOrEqual(MAX_PHONE_HEADER_PX)
  const graph = (await page.locator('.react-flow').boundingBox())!
  expect(graph.x).toBe(0)
  expect(graph.width).toBe(width)
}

for (const size of PHONES) {
  test(`at ${size.width}px the tree header fits one line and the graph the whole width`, async ({
    page,
  }) => {
    await page.setViewportSize(size)
    const treeId = await seedPublicTree(page)
    await page.goto(`/tree/${treeId}`)
    await expect(page.locator('.react-flow')).toBeVisible()
    await expectGraphTakesTheScreen(page, size.width)

    const menu = page.getByRole('button', { name: 'Actions de l’arbre' })
    await expectNoAccessibilityViolations(page)
    for (const action of OWNER_ACTIONS) {
      await expect(page.locator('.tree-header').getByLabel(action, { exact: true })).toBeHidden()
    }
    await menu.click()
    await expect(menu).toHaveAttribute('aria-expanded', 'true')
    for (const action of OWNER_ACTIONS) {
      const item = page.locator('.tree-header').getByLabel(action, { exact: true })
      await expect(item).toBeVisible()
      const box = (await item.boundingBox())!
      expect(box.height, action).toBeGreaterThanOrEqual(MIN_TOUCH_PX)
    }
    // The open menu covers the graph controls beneath it, as any drop-down does: axe counts that
    // overlap as crowded targets, so the page is checked with the menu closed.
    await page.keyboard.press('Escape')
    await expect(menu).toHaveAttribute('aria-expanded', 'false')
    await expect(menu).toBeFocused()
    await menu.click()
    await page.locator('#tree-title').click()
    await expect(menu).toHaveAttribute('aria-expanded', 'false')

    await page.getByLabel('Voir les membres').click()
    await expect(page.getByRole('heading', { name: 'Membres' })).toBeVisible()
    await expect(page.locator('.tree-sidebar')).toHaveAttribute('open', '')
    await page.getByLabel('Voir les membres').click()
    await expect(page.getByRole('heading', { name: 'Membres' })).toBeHidden()

    const visitorContext = await newVisitorContext(page.context().browser()!)
    const visitor = await visitorContext.newPage()
    await visitor.setViewportSize(size)
    await visitor.goto(`/tree/${treeId}`)
    await expect(visitor.locator('.react-flow')).toBeVisible()
    await expectGraphTakesTheScreen(visitor, size.width)
    await visitor.getByRole('button', { name: 'Outils' }).click()
    const connections = visitor.locator('summary', { hasText: 'Connexions' })
    await expect(connections).toBeVisible()
    expect((await connections.boundingBox())!.height).toBeGreaterThanOrEqual(MIN_TOUCH_PX)
    await expect(connections).toHaveCSS('border-top-style', 'solid')
    await expectNoAccessibilityViolations(visitor)
    await visitorContext.close()
  })
}

test('on a desktop the tree header keeps its actions inline and the members column', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  const treeId = await seedPublicTree(page)
  await page.goto(`/tree/${treeId}`)
  await expect(page.locator('.react-flow')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Actions de l’arbre' })).toBeHidden()
  await expect(page.getByRole('link', { name: 'Journal de l’arbre' })).toBeVisible()
  expect((await page.locator('.tree-sidebar').boundingBox())!.width).toBe(40)
})

/** Two founders, their three children and four grandchildren: wider than a phone at 60 %. */
async function seedThreeGenerations(page: Page) {
  const owner = await registerThroughUi(page)
  const treeId = await seedTree({
    ownerEmail: owner.email,
    name: 'Famille Diallo',
    visibility: 'PUBLIC',
  })
  const names = [
    'Awa',
    'Moussa',
    'Fatou',
    'Ibrahima',
    'Mariama',
    'Oumar',
    'Aminata',
    'Sekou',
    'Kadiatou',
    'Alpha',
  ]
  const ids: string[] = []
  for (const firstName of names)
    ids.push(await seedMember(treeId, { firstName, lastName: 'Diallo' }))
  const children = (indexes: number[]) =>
    indexes.map((index) => ({ childId: ids[index]!, filiation: 'BIOLOGICAL' as const }))
  await seedUnion(treeId, {
    type: 'MARRIAGE',
    parentIds: [ids[0]!, ids[1]!],
    children: children([2, 3, 4]),
  })
  await seedUnion(treeId, {
    type: 'MARRIAGE',
    parentIds: [ids[2]!, ids[5]!],
    children: children([6, 7]),
  })
  await seedUnion(treeId, {
    type: 'MARRIAGE',
    parentIds: [ids[3]!, ids[8]!],
    children: children([9]),
  })
  return treeId
}

function within(
  inner: { x: number; y: number; width: number; height: number },
  outer: typeof inner,
) {
  return (
    inner.x >= outer.x &&
    inner.y >= outer.y &&
    inner.x + inner.width <= outer.x + outer.width &&
    inner.y + inner.height <= outer.y + outer.height
  )
}

function overlap(a: { x: number; y: number; width: number; height: number }, b: typeof a) {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height
}

for (const size of PHONES) {
  test(`at ${size.width}px a wide family opens on its founders, controls in one row`, async ({
    page,
  }) => {
    await page.setViewportSize(size)
    const treeId = await seedThreeGenerations(page)
    await page.goto(`/tree/${treeId}`)
    const graph = page.locator('.react-flow')
    await expect(graph).toBeVisible()

    const stage = (await graph.boundingBox())!
    for (const founder of ['Awa Diallo', 'Moussa Diallo']) {
      const card = page.locator('.react-flow__node-member', { hasText: founder.split(' ')[0] })
      await expect
        .poll(async () => within((await card.boundingBox())!, stage), { message: founder })
        .toBe(true)
    }

    const controls = (await page.locator('.react-flow__controls').boundingBox())!
    expect(controls.height).toBeLessThan(2 * MIN_TOUCH_PX)
    const help = (await page.locator('.family-graph-canvas-area > .tour-help').boundingBox())!
    const minimap = (await page.locator('.graph-minimap-toggle').boundingBox())!
    expect(overlap(controls, help)).toBe(false)
    expect(overlap(controls, minimap)).toBe(false)
    expect(within(controls, stage)).toBe(true)
  })
}
