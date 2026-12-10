import 'server-only'
import { randomUUID } from 'node:crypto'
import { Resend } from 'resend'
import type { Logger } from '@/core/use-cases/ports/logger'
import { retryWithBackoff, type RetryOptions } from '@/infrastructure/resilience/retry-with-backoff'
import { TimeoutError, withTimeout } from '@/infrastructure/resilience/with-timeout'

export type ResendConfig = {
  readonly apiKey: string
  readonly from: string
  readonly appUrl: string
  readonly logger: Logger
}

export type OutgoingEmail = { readonly to: string; readonly subject: string; readonly html: string }

const ATTEMPT_TIMEOUT_MS = 5_000
const RETRY: RetryOptions = { maxAttempts: 3, baseDelayMs: 300, maxDelayMs: 2_000 }
const TOO_MANY_REQUESTS = 429
const FIRST_SERVER_ERROR = 500

/** A refused delivery, carrying what is needed to decide whether retrying can help. */
class DeliveryError extends Error {
  constructor(
    message: string,
    readonly statusCode: number | null,
    readonly code: string,
  ) {
    super(message)
    this.name = 'DeliveryError'
  }
}

/** Sends the application's emails through Resend, for every mailer. */
export class ResendDelivery {
  constructor(private readonly config: ResendConfig) {}

  /**
   * Sends one email, retrying what may clear up. reason: never throws — every email is a
   * side effect of something already recorded (a proposal, an invitation, a reset request), and a
   * failure surfacing there would undo nothing; it is logged as `failure` instead, without the
   * recipient's address.
   */
  async send(email: OutgoingEmail, failure: string): Promise<void> {
    // reason: the same key on every attempt, so a send that succeeded but timed out is not
    // delivered twice when retried.
    const idempotencyKey = randomUUID()
    try {
      await retryWithBackoff(() => this.deliver(email, idempotencyKey), isTransient, RETRY)
    } catch (error) {
      this.config.logger.error(failure, error)
    }
  }

  /** An absolute link into the application, for the body of an email. */
  link(path: string, query: Readonly<Record<string, string>> = {}): string {
    const url = new URL(path, this.config.appUrl)
    for (const [name, value] of Object.entries(query)) url.searchParams.set(name, value)
    return url.toString()
  }

  private async deliver(email: OutgoingEmail, idempotencyKey: string): Promise<void> {
    const sending = new Resend(this.config.apiKey).emails.send(
      { from: this.config.from, ...email },
      { idempotencyKey },
    )
    const { error } = await withTimeout(sending, ATTEMPT_TIMEOUT_MS)
    if (error) throw new DeliveryError(error.message, error.statusCode, error.name)
  }
}

/** Network failures, timeouts, throttling and server errors may clear up; quotas and bad input will not. */
function isTransient(error: unknown): boolean {
  if (error instanceof TimeoutError) return true
  if (!(error instanceof DeliveryError)) return false
  if (error.statusCode === null) return true
  const throttled = error.statusCode === TOO_MANY_REQUESTS && error.code === 'rate_limit_exceeded'
  return throttled || error.statusCode >= FIRST_SERVER_ERROR
}
