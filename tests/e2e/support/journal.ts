import type { Page } from '@playwright/test'

/** The entries of a tree's journal, newest first — not the other lists of the page. */
export function journalEntries(page: Page) {
  return page.getByRole('list', { name: 'Entrées du journal' }).locator(':scope > li')
}
