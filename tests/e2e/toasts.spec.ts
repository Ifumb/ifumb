import type { Page } from '@playwright/test'
import { registerThroughUi } from '@tests/e2e/support/accounts'
import { expect, expectNoAccessibilityViolations, test } from '@tests/e2e/support/fixtures'
import { seedTree } from '@tests/support/seed-trees'

const PHONE = { width: 390, height: 844 }
const SAVED = 'ont été enregistrées'

async function editOwnTree(page: Page) {
  const owner = await registerThroughUi(page)
  const id = await seedTree({
    ownerEmail: owner.email,
    name: 'Famille Toast',
    visibility: 'PRIVATE',
  })
  await page.goto(`/tree/${id}/settings`)
  await page.getByLabel('Description').fill('Une description')
  await page.getByRole('button', { name: 'Enregistrer les modifications' }).click()
  return { id, toast: page.getByRole('status').filter({ hasText: SAVED }) }
}

test('a success toast shows under the header on a wide screen and can be closed', async ({
  page,
}) => {
  const { toast } = await editOwnTree(page)

  await expect(toast).toBeVisible()
  const box = await toast.boundingBox()
  const viewport = page.viewportSize()
  expect(box && viewport && box.x > viewport.width / 2 && box.y < viewport.height / 2).toBe(true)
  await expectNoAccessibilityViolations(page)

  await toast.getByRole('button', { name: 'Fermer le message' }).click()
  await expect(toast).toHaveCount(0)
})

test('a success toast shows at the bottom of a phone screen and leaves by itself', async ({
  page,
}) => {
  await page.setViewportSize(PHONE)
  const { toast } = await editOwnTree(page)

  await expect(toast).toBeVisible()
  const box = await toast.boundingBox()
  expect(box && box.y > PHONE.height / 2).toBe(true)
  await expectNoAccessibilityViolations(page)
  await expect(toast).toHaveCount(0, { timeout: 10_000 })
})

test('a toast raised from a modal is shown and announced inside it', async ({ page }) => {
  const owner = await registerThroughUi(page)
  const id = await seedTree({
    ownerEmail: owner.email,
    name: 'Famille Modale',
    visibility: 'PRIVATE',
  })
  await page.goto(`/tree/${id}`)
  await page.getByRole('link', { name: 'Inviter', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Inviter un collaborateur' })
  await dialog.getByLabel('Email').fill('toast-modal@ifumb.test')
  await dialog.getByRole('button', { name: 'Envoyer l’invitation' }).click()

  const toast = dialog.getByRole('status').filter({ hasText: 'Invitation envoyée' })
  await expect(toast).toBeVisible()
  await expectNoAccessibilityViolations(page)
  await toast.getByRole('button', { name: 'Fermer le message' }).click()
  await expect(toast).toHaveCount(0)
  await expect(dialog).toBeVisible()
})
