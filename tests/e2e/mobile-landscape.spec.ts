import type { Locator, Page } from '@playwright/test'
import { registerThroughUi } from '@tests/e2e/support/accounts'
import { expect, expectNoAccessibilityViolations, test } from '@tests/e2e/support/fixtures'
import { seedMember } from '@tests/support/seed-family'
import { seedTree } from '@tests/support/seed-trees'

/** A phone turned sideways: wider than the 768 px breakpoint, but only 360 px tall. */
const LANDSCAPE_PHONE = { width: 780, height: 360 }
const MAX_PHONE_HEADER_PX = 60
const MIN_TOUCH_PX = 44

async function boxOf(locator: Locator) {
  const box = await locator.boundingBox()
  expect(box, 'element is rendered').not.toBeNull()
  return box!
}

async function expectNoPageScroll(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollHeight - window.innerHeight,
  )
  expect(overflow).toBeLessThanOrEqual(0)
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize(LANDSCAPE_PHONE)
})

test('a landscape phone gets the phone layout of the tree, without page scroll', async ({
  page,
}) => {
  const owner = await registerThroughUi(page)
  const treeId = await seedTree({
    ownerEmail: owner.email,
    name: 'Famille Diallo de Conakry',
    visibility: 'PUBLIC',
  })
  await seedMember(treeId, { firstName: 'Awa', lastName: 'Diallo' })
  await page.goto(`/tree/${treeId}`)
  await expect(page.locator('.react-flow')).toBeVisible()

  await expectNoPageScroll(page)
  await expect(page.getByLabel('Menu', { exact: true })).toBeVisible()
  expect((await boxOf(page.locator('.tree-header'))).height).toBeLessThanOrEqual(
    MAX_PHONE_HEADER_PX,
  )
  const menu = page.getByRole('button', { name: 'Actions de l’arbre' })
  await expect(menu).toBeVisible()
  expect((await boxOf(page.getByLabel('Voir les membres'))).height).toBeGreaterThanOrEqual(
    MIN_TOUCH_PX,
  )
  for (const control of await page.locator('.react-flow__controls-button').all()) {
    expect((await boxOf(control)).height).toBeGreaterThanOrEqual(MIN_TOUCH_PX)
  }
  await expect(page.locator('.graph-centre input')).toHaveCSS('font-size', '16px')
  const tools = await boxOf(page.getByRole('button', { name: 'Outils' }))
  const minimap = await boxOf(page.locator('.graph-minimap-toggle'))
  expect(tools.y + tools.height <= minimap.y || minimap.y + minimap.height <= tools.y).toBe(true)
  await expectNoAccessibilityViolations(page)
})

test('a landscape phone shows the dashboard tour beside its target, not over it', async ({
  page,
}) => {
  const owner = await registerThroughUi(page)
  await seedTree({ ownerEmail: owner.email, name: 'Arbre de paysage', visibility: 'PRIVATE' })
  await page.goto('/dashboard')
  await page.getByRole('button', { name: 'Rejouer la visite guidée' }).click()
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /Suivant/ })
    .click()
  const tour = page.getByRole('dialog', { name: 'Vos arbres' })
  await expect(tour).toBeVisible()

  await expect
    .poll(async () => {
      const bubble = await boxOf(tour)
      const target = await boxOf(page.locator('#tour-tree-list'))
      const apart =
        bubble.y + bubble.height <= target.y + 1 || bubble.y >= target.y + target.height - 1
      const inside = bubble.y >= 0 && bubble.y + bubble.height <= LANDSCAPE_PHONE.height
      return apart && inside
    })
    .toBe(true)
})
