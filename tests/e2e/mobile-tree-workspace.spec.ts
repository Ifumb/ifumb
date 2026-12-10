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
