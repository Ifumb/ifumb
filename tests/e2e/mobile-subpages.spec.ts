import type { Page } from '@playwright/test'
import { registerThroughUi } from '@tests/e2e/support/accounts'
import { expect, expectNoAccessibilityViolations, test } from '@tests/e2e/support/fixtures'
import { seedMember, seedUnion } from '@tests/support/seed-family'
import { seedTree } from '@tests/support/seed-trees'

const PHONE = { width: 360, height: 780 }
const MIN_TOUCH_PX = 44
const TREE_NAME = 'Famille Diallo de Conakry'
const MY_TREES = 'Mes arbres'

async function seedFamily(page: Page) {
  const owner = await registerThroughUi(page)
  const treeId = await seedTree({ ownerEmail: owner.email, name: TREE_NAME, visibility: 'PUBLIC' })
  const awa = await seedMember(treeId, { firstName: 'Awa', lastName: 'Diallo' })
  const moussa = await seedMember(treeId, { firstName: 'Moussa', lastName: 'Diallo' })
  const alpha = await seedMember(treeId, { firstName: 'Alpha', lastName: 'Diallo' })
  const unionId = await seedUnion(treeId, {
    type: 'MARRIAGE',
    parentIds: [awa, moussa],
    children: [{ childId: alpha, filiation: 'BIOLOGICAL' }],
  })
  return { treeId, memberId: alpha, unionId }
}

const trail = (page: Page) => page.getByRole('navigation', { name: 'Fil d’Ariane' })

test.beforeEach(async ({ page }) => {
  await page.setViewportSize(PHONE)
})

test('on a phone the member page keeps the member name and its tabs on one line', async ({
  page,
}) => {
  const { treeId, memberId } = await seedFamily(page)
  await page.goto(`/tree/${treeId}/member/${memberId}`)

  const current = trail(page).locator('[aria-current="page"]')
  await expect(current).toHaveText('Alpha Diallo')
  expect(await current.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true)

  const tabs = await page.getByRole('tab').all()
  const boxes = await Promise.all(tabs.map(async (tab) => (await tab.boundingBox())!))
  for (const box of boxes) {
    expect(box.y).toBe(boxes[0]!.y)
    expect(box.height).toBeGreaterThanOrEqual(MIN_TOUCH_PX)
    expect(box.height).toBeLessThan(2 * MIN_TOUCH_PX - 20)
  }
  await expectNoAccessibilityViolations(page)
})

test('every page below a tree shows its place in a breadcrumb, not a back link', async ({
  page,
}) => {
  const { treeId, memberId, unionId } = await seedFamily(page)
  const tree = `/tree/${treeId}`
  const member = `${tree}/member/${memberId}`
  const union = `${tree}/union/${unionId}`
  const pages: readonly (readonly [string, readonly string[]])[] = [
    ['/trees/new', [MY_TREES]],
    [`${tree}/settings`, [MY_TREES, TREE_NAME]],
    [`${tree}/history`, [MY_TREES, TREE_NAME]],
    [`${tree}/collaborators`, [MY_TREES, TREE_NAME]],
    [`${tree}/pending`, [MY_TREES, TREE_NAME]],
    [`${tree}/connection-requests`, [MY_TREES, TREE_NAME]],
    [`${tree}/links`, [MY_TREES, TREE_NAME]],
    [`${tree}/suggestions`, [MY_TREES, TREE_NAME]],
    [`${tree}/members/new`, [MY_TREES, TREE_NAME]],
    [`${tree}/unions/new`, [MY_TREES, TREE_NAME]],
    [`${member}/edit`, [MY_TREES, TREE_NAME, 'Alpha Diallo']],
    [`${member}/photo`, [MY_TREES, TREE_NAME, 'Alpha Diallo']],
    [union, [MY_TREES, TREE_NAME]],
    [`${union}/edit`, [MY_TREES, TREE_NAME, 'Union']],
  ]
  for (const [path, crumbs] of pages) {
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1 }), path).toBeVisible()
    await expect(trail(page).getByRole('link'), path).toHaveText(crumbs)
    await expect(page.getByText(/^Retour à /), path).toHaveCount(0)
  }
})
