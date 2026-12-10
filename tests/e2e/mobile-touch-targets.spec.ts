import type { Page } from '@playwright/test'
import { registerThroughUi } from '@tests/e2e/support/accounts'
import { expect, expectNoAccessibilityViolations, test } from '@tests/e2e/support/fixtures'
import { seedMember, seedUnion } from '@tests/support/seed-family'
import { seedTree } from '@tests/support/seed-trees'

/** Smallest comfortable finger target, from the Apple and Android guides (and WCAG 2.5.5). */
const MIN_TOUCH_PX = 44
const PHONE = { width: 390, height: 844 }
const NARROW_PHONE_WIDTH = 360

/**
 * Targets the rule does not apply to, each with its reason:
 * - a link inside a sentence (WCAG 2.5.8 inline exception), recognised by other text in its line;
 * - a card of the family graph, whose size follows the zoom the person chooses;
 * - a checkbox or radio, whose whole label is clickable;
 * - the skip link, off screen until focused;
 * - the React Flow credit, owned by the library;
 * - « Retour à … » links, replaced by the breadcrumb in lot 5 of the mobile audit.
 */
async function smallTouchTargets(page: Page, minimum: number) {
  return page.evaluate((min) => {
    const targets = document.querySelectorAll<HTMLElement>(
      'a[href], button, summary, select, input:not([type=hidden]), [role=button], [role=tab]',
    )
    const exempt = (target: HTMLElement) => {
      if (target.matches('.skip-link, .react-flow__attribution a')) return true
      if (target.closest('.react-flow__node')) return true
      if (target.matches('input[type=checkbox], input[type=radio]'))
        return !!target.closest('label') || !!target.id
      if (/^Retour à /.test(target.textContent?.trim() ?? '')) return true
      const container =
        target.parentElement?.closest('p, li, dd, dt, label, td') ?? target.parentElement
      const line = container?.textContent?.replace(/\s+/g, ' ').trim() ?? ''
      const own = target.textContent?.replace(/\s+/g, ' ').trim() ?? ''
      return target.matches('a') && own.length > 0 && line !== own
    }
    return (
      [...targets]
        .filter((target) => target.getClientRects().length > 0)
        .filter((target) => getComputedStyle(target).visibility !== 'hidden')
        // A closed <details> still lays out its content, but nobody can see or touch it.
        .filter((target) => target.tagName === 'SUMMARY' || !target.closest('details:not([open])'))
        .filter((target) => !exempt(target))
        .map((target) => ({ target, box: target.getBoundingClientRect() }))
        .filter(({ box }) => box.width < min || box.height < min)
        .map(({ target, box }) => {
          const name = target.getAttribute('aria-label') ?? target.textContent ?? target.tagName
          return `${name.replace(/\s+/g, ' ').trim().slice(0, 40)} ${Math.round(box.width)}x${Math.round(box.height)}`
        })
    )
  }, minimum)
}

async function expectComfortableTargets(page: Page, path: string) {
  await page.goto(path)
  await page.waitForLoadState('networkidle')
  expect.soft(await smallTouchTargets(page, MIN_TOUCH_PX), path).toEqual([])
}

test('phone buttons and standalone links are at least 44px', async ({ page }) => {
  await page.setViewportSize(PHONE)
  for (const path of ['/', '/login', '/forgot-password', '/explore']) {
    await expectComfortableTargets(page, path)
  }
  const owner = await registerThroughUi(page)
  const treeId = await seedTree({
    ownerEmail: owner.email,
    name: 'Famille Diallo',
    visibility: 'PRIVATE',
  })
  const awa = await seedMember(treeId, { firstName: 'Awa', lastName: 'Diallo' })
  const moussa = await seedMember(treeId, { firstName: 'Moussa', lastName: 'Diallo' })
  const fatou = await seedMember(treeId, { firstName: 'Fatou', lastName: 'Diallo' })
  const unionId = await seedUnion(treeId, {
    type: 'MARRIAGE',
    parentIds: [awa, moussa],
    children: [{ childId: fatou, filiation: 'BIOLOGICAL' }],
  })
  const signedIn = [
    '/dashboard',
    '/notifications',
    `/tree/${treeId}`,
    `/tree/${treeId}/member/${awa}`,
    `/tree/${treeId}/union/${unionId}`,
  ]
  for (const path of signedIn) await expectComfortableTargets(page, path)
  await page.goto(`/tree/${treeId}`)
  await page.getByRole('button', { name: 'Outils' }).click()
  await expect(page.locator('#tour-btn-filters')).toBeVisible()
  expect.soft(await smallTouchTargets(page, MIN_TOUCH_PX), 'graph tools').toEqual([])

  await page.goto('/dashboard')
  await page.locator('.mobile-navigation summary').click()
  await expect(page.getByRole('navigation', { name: 'Navigation mobile' })).toBeVisible()
  expect.soft(await smallTouchTargets(page, MIN_TOUCH_PX), 'mobile menu').toEqual([])
  await expectNoAccessibilityViolations(page)

  await page.setViewportSize({ ...PHONE, width: NARROW_PHONE_WIDTH })
  for (const path of ['/dashboard', `/tree/${treeId}`, `/tree/${treeId}/member/${awa}`]) {
    await page.goto(path)
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow, path).toBeLessThanOrEqual(0)
  }
})

test('desktop controls keep their compact size', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  await registerThroughUi(page)
  const help = page.getByRole('button', { name: 'Rejouer la visite guidée' })
  await expect(help).toHaveCSS('height', '32px')
})
