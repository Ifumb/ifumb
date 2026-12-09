import type { ConsoleMessage } from '@playwright/test'
import { expect, test } from '@playwright/test'

test('the deployed app is alive', async ({ request }) => {
  const health = await request.get('/api/health')

  expect(health.status()).toBe(200)
})

// reason: Chromium itself logs this through its Credential Management / FedCM probe on any page
// with a password field, independently of our code — not an application error.
const BROWSER_NOISE = ["Provider's accounts list is empty."]

// Chromium logs every failed resource load as a console error, located at the resource's URL.
const FAILED_LOAD_PREFIX = 'Failed to load resource'

/**
 * reason: Vercel injects its own toolbar script (team member "Live Feedback"), which probes
 * vercel.com/api/jwt to check whether the visitor is a team member — an anonymous visitor
 * (including this check) correctly gets a 403 there. Not our origin, not our bug. Depending on when
 * the toolbar loads, that 403 also reaches the console, so a failed load is ignored there only when
 * it comes from another origin; our own failed loads are caught by both checks below.
 */
function isForeignLoadFailure(message: ConsoleMessage, deployedOrigin: string): boolean {
  if (!message.text().startsWith(FAILED_LOAD_PREFIX)) return false
  const { url } = message.location()
  return URL.canParse(url) && new URL(url).origin !== deployedOrigin
}

test('the home page renders without console errors', async ({ page }) => {
  const deployedOrigin = new URL(process.env.SMOKE_BASE_URL!).origin
  const consoleErrors: string[] = []
  page.on('console', (message) => {
    if (
      message.type() === 'error' &&
      !BROWSER_NOISE.includes(message.text()) &&
      !isForeignLoadFailure(message, deployedOrigin)
    ) {
      consoleErrors.push(`${message.text()} (${message.location().url})`)
    }
  })
  const failedRequests: string[] = []
  page.on('response', (response) => {
    const sameOrigin = new URL(response.url()).origin === deployedOrigin
    if (sameOrigin && response.status() >= 400) {
      failedRequests.push(`${response.status()} ${response.url()}`)
    }
  })

  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

  expect(failedRequests).toEqual([])
  expect(consoleErrors).toEqual([])
})
