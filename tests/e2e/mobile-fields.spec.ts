import type { Page } from '@playwright/test'
import { registerThroughUi } from '@tests/e2e/support/accounts'
import { expect, expectNoAccessibilityViolations, test } from '@tests/e2e/support/fixtures'
import { seedMember } from '@tests/support/seed-family'
import { seedTree } from '@tests/support/seed-trees'

/** Below this size, Safari on iOS zooms into a field as soon as it is touched. */
const IOS_NO_ZOOM_FONT_PX = 16
const DESKTOP_FIELD_FONT_PX = 14
const PHONE = { width: 390, height: 844 }
const NARROW_PHONE_WIDTH = 360
const FIELDS = 'input:not([type=checkbox]):not([type=radio]):not([type=hidden]), select, textarea'

/** Font size of every visible field, keyed by its name, so a failure names the field. */
async function fieldFontSizes(page: Page) {
  return page.locator(FIELDS).evaluateAll((fields) =>
    fields
      .filter((field) => field.getClientRects().length > 0)
      .map((field) => ({
        field: field.getAttribute('name') ?? field.getAttribute('aria-label') ?? field.id,
        size: parseFloat(getComputedStyle(field).fontSize),
      })),
  )
}

async function expectFieldsAtLeast(page: Page, path: string, minimum: number) {
  await page.goto(path)
  await expect(page.locator(FIELDS).filter({ visible: true }).first()).toBeVisible()
  const sizes = await fieldFontSizes(page)
  expect(sizes.length, path).toBeGreaterThan(0)
  expect(
    sizes.filter(({ size }) => size < minimum),
    path,
  ).toEqual([])
}

async function expectNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBeLessThanOrEqual(0)
}

test('phone form fields are large enough that iOS does not zoom into them', async ({ page }) => {
  await page.setViewportSize(PHONE)
  for (const path of ['/login', '/register', '/forgot-password']) {
    await expectFieldsAtLeast(page, path, IOS_NO_ZOOM_FONT_PX)
  }
  const owner = await registerThroughUi(page)
  const treeId = await seedTree({
    ownerEmail: owner.email,
    name: 'Famille Diallo',
    visibility: 'PUBLIC',
  })
  const memberId = await seedMember(treeId, { firstName: 'Awa', lastName: 'Diallo' })
  const signedIn = [
    '/trees/new',
    `/tree/${treeId}`,
    `/tree/${treeId}/settings`,
    `/tree/${treeId}/members/new`,
    `/tree/${treeId}/member/${memberId}/edit`,
    `/tree/${treeId}/unions/new`,
    `/tree/${treeId}/collaborators`,
    `/tree/${treeId}/history`,
    '/account/password',
    '/explore',
    '/explore/members',
  ]
  for (const path of signedIn) await expectFieldsAtLeast(page, path, IOS_NO_ZOOM_FONT_PX)
  await expectNoAccessibilityViolations(page)

  await page.setViewportSize({ ...PHONE, width: NARROW_PHONE_WIDTH })
  for (const path of [
    `/tree/${treeId}/members/new`,
    `/tree/${treeId}/unions/new`,
    `/tree/${treeId}`,
  ]) {
    await page.goto(path)
    await expectNoHorizontalScroll(page)
  }
})

test('desktop form fields keep their compact size', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.goto('/login')
  await expect(page.getByLabel('Email', { exact: true })).toHaveCSS(
    'font-size',
    `${DESKTOP_FIELD_FONT_PX}px`,
  )
})
