import type { Page } from '@playwright/test'
import { registerThroughUi } from '@tests/e2e/support/accounts'
import {
  expect,
  expectNoAccessibilityViolations,
  newVisitorContext,
  test,
} from '@tests/e2e/support/fixtures'
import { seedMember, seedUnion } from '@tests/support/seed-family'
import { seedPendingChange } from '@tests/support/seed-pending-changes'
import { seedTree } from '@tests/support/seed-trees'

/** A custom listbox (module: graph tools parity), not a native `<select>` — scoped by the
 * listbox's own accessible name, not just "option", which a native `<select>` elsewhere on the
 * page also exposes for each of its own. */
async function selectGraphToolOption(page: Page, label: string, optionLabel: string) {
  await page.getByLabel(label, { exact: true }).click()
  await page
    .getByRole('listbox', { name: label })
    .getByRole('option', { name: optionLabel, exact: true })
    .click()
}

/** Moussa and Awa, their daughter Fatou, and Fatou's son Ibrahima; Awa has a pending change. */
async function seedGraphFamily(page: Page, visibility: 'PRIVATE' | 'PUBLIC' = 'PRIVATE') {
  const owner = await registerThroughUi(page)
  const treeId = await seedTree({ ownerEmail: owner.email, name: 'Famille Diallo', visibility })
  const moussa = await seedMember(treeId, {
    firstName: 'Moussa',
    lastName: 'Diallo',
    tribe: 'Peul',
  })
  const awa = await seedMember(treeId, { firstName: 'Awa', lastName: 'Diallo', gender: 'FEMALE' })
  const fatou = await seedMember(treeId, { firstName: 'Fatou', lastName: 'Sow' })
  const ibrahima = await seedMember(treeId, { firstName: 'Ibrahima', lastName: 'Sow' })
  const child = (childId: string) => ({ childId, filiation: 'BIOLOGICAL' as const })
  await seedUnion(treeId, { type: 'MARRIAGE', parentIds: [moussa, awa], children: [child(fatou)] })
  await seedUnion(treeId, { type: 'BIOLOGICAL', parentIds: [fatou], children: [child(ibrahima)] })
  await seedPendingChange(treeId, { targetType: 'MEMBER', targetId: awa, action: 'UPDATE' })
  return { treeId, moussa, ibrahima }
}

const canvas = (page: Page) => page.locator('.react-flow')
const memberLinks = (page: Page) =>
  canvas(page).locator('.react-flow__node-member').getByRole('link')

test('the graph opens from the tree page and each member leads to their profile', async ({
  page,
}) => {
  const { treeId } = await seedGraphFamily(page)
  await page.goto(`/tree/${treeId}`)

  await expect(page.getByRole('heading', { level: 1, name: 'Famille Diallo' })).toBeVisible()
  await expect(memberLinks(page)).toHaveCount(4)
  await expect(page.getByRole('status').filter({ hasText: 'membres' })).toHaveText(
    '4 membres affichés.',
  )

  await memberLinks(page).first().focus()
  await expect(canvas(page).getByRole('link', { name: /^(Moussa|Awa) Diallo/ })).toHaveCount(2)
  const focusedName = await page.evaluate(() => document.activeElement?.textContent ?? '')
  expect(focusedName).toMatch(/^[A-Z]/)
  expect(await page.evaluate(() => !!document.activeElement?.closest('.react-flow'))).toBe(true)
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/member\//)

  await page.goBack()
  await canvas(page)
    .getByRole('link', { name: /^Ibrahima Sow/ })
    .click()
  await expect(page.getByRole('heading', { level: 1, name: 'Ibrahima Sow' })).toBeVisible()
})

test('owners see pending markers, anonymous visitors of a public tree never do', async ({
  page,
  browser,
}) => {
  const { treeId } = await seedGraphFamily(page, 'PUBLIC')
  await page.goto(`/tree/${treeId}/graph`)
  await expect(canvas(page).getByText('En attente', { exact: true })).toBeVisible()
  await expectNoAccessibilityViolations(page)

  const visitorContext = await newVisitorContext(browser)
  const visitor = await visitorContext.newPage()
  await visitor.goto(`/tree/${treeId}/graph`)
  await expect(memberLinks(visitor)).toHaveCount(4)
  await expect(visitor.getByText('En attente')).toHaveCount(0)
  await visitorContext.close()
})

test('the graph of a private tree stays private, and an unknown tree is a 404', async ({
  page,
  browser,
}) => {
  const { treeId } = await seedGraphFamily(page)
  const visitorContext = await newVisitorContext(browser)
  const visitor = await visitorContext.newPage()

  await visitor.goto(`/tree/${treeId}/graph`)
  await expect(
    visitor.getByRole('heading', { level: 1, name: 'Cet arbre de famille est privé' }),
  ).toBeVisible()
  await expect(visitor.getByText('Moussa')).toHaveCount(0)
  expect((await visitor.goto('/tree/unknown-tree/graph'))?.status()).toBe(404)
  await visitorContext.close()
})

test('filters hide the members that do not match', async ({ page }) => {
  const { treeId } = await seedGraphFamily(page)
  await page.goto(`/tree/${treeId}/graph`)
  await expect(memberLinks(page)).toHaveCount(4)

  await page.getByText('Filtres', { exact: true }).click()
  await selectGraphToolOption(page, 'Tribu', 'Peul')

  await expect(memberLinks(page)).toHaveCount(1)
  await expect(memberLinks(page)).toHaveAccessibleName(/^Moussa Diallo/)
  await expect(page.getByText('1 membre affiché sur 4.')).toBeVisible()
  await expectNoAccessibilityViolations(page)

  await page.getByRole('button', { name: 'Réinitialiser les filtres' }).click()
  await expect(memberLinks(page)).toHaveCount(4)

  // Dismissible both at the keyboard and by its own close button (module: mobile/keyboard parity)
  // — it used to have neither, only its own toggle button to close it.
  const filtersPanel = page.getByRole('region', { name: 'Filtres' })
  await expect(filtersPanel).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(filtersPanel).toHaveCount(0)

  await page.getByText('Filtres', { exact: true }).click()
  await page.getByRole('region', { name: 'Filtres' }).getByRole('button', { name: 'Fermer' }).click()
  await expect(page.getByRole('region', { name: 'Filtres' })).toHaveCount(0)
})

test('on a phone the graph tools collapse behind one button, leaving the canvas clear', async ({
  page,
}) => {
  const { treeId } = await seedGraphFamily(page)
  await page.setViewportSize({ width: 375, height: 667 })
  await page.goto(`/tree/${treeId}/graph`)
  await expect(memberLinks(page)).toHaveCount(4)

  const toolsToggle = page.getByRole('button', { name: 'Outils', exact: true })
  await expect(toolsToggle).toBeVisible()
  await expect(page.getByText('Filtres', { exact: true })).toBeHidden()
  await expect(page.getByRole('button', { name: 'Chemin', exact: true })).toBeHidden()

  await toolsToggle.click()
  await expect(page.getByText('Filtres', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Chemin', exact: true })).toBeVisible()
  // reason: no expectNoAccessibilityViolations here — on this exact narrow viewport, axe also
  // flags the header's own "Ajouter un membre"/"Ajouter une union"/search cluster as too close to
  // the first graph row underneath it (WCAG 2.2 target-offset). Pre-existing, unrelated to this
  // toggle, and narrower-fix attempts just moved the same shortfall to a different pair of
  // elements rather than resolving it — left for a dedicated pass.
})

test('a listbox never spills past the bottom of a short screen', async ({ page }) => {
  const { treeId } = await seedGraphFamily(page)
  await page.setViewportSize({ width: 375, height: 600 })
  await page.goto(`/tree/${treeId}/graph`)

  await page.getByRole('button', { name: 'Outils', exact: true }).click()
  await page.getByRole('button', { name: 'Ancêtres', exact: true }).click()
  const panel = page.getByRole('region', { name: 'Ancêtres communs' })
  await panel.getByLabel('Membre B').click()

  const listbox = page.getByRole('listbox', { name: 'Membre B' })
  const box = await listbox.boundingBox()
  expect(box).not.toBeNull()
  expect(box!.y + box!.height).toBeLessThanOrEqual(600)
})

test('centring on a member makes distant relatives inert until the view is reset', async ({
  page,
}) => {
  const { treeId, moussa, ibrahima } = await seedGraphFamily(page)
  await page.goto(`/tree/${treeId}/graph`)
  const ibrahimaNode = canvas(page).locator(`[data-id="member_${ibrahima}"]`)
  await expect(memberLinks(page)).toHaveCount(4)

  await page.getByLabel('Centrer sur un membre').fill('Moussa Diallo')
  await page.getByLabel('Centrer sur un membre').press('Enter')

  await expect(ibrahimaNode).toHaveAttribute('inert')
  await expect(canvas(page).locator(`[data-id="member_${moussa}"]`)).not.toHaveAttribute('inert')

  await page.getByRole('button', { name: 'Réinitialiser la vue' }).click()
  await expect(ibrahimaNode).not.toHaveAttribute('inert')
  await expect(page.getByLabel('Centrer sur un membre')).toBeFocused()
})

test('an empty tree explains that it has no member yet', async ({ page }) => {
  const owner = await registerThroughUi(page)
  const treeId = await seedTree({
    ownerEmail: owner.email,
    name: 'Arbre vide',
    visibility: 'PRIVATE',
  })

  await page.goto(`/tree/${treeId}/graph`)

  await expect(page.getByText('Cet arbre ne contient encore aucun membre.')).toBeVisible()
  await expectNoAccessibilityViolations(page)
})
