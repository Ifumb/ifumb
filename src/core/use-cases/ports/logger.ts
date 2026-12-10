import 'server-only'

/**
 * Where the application reports, for the team and never for the person using it, what went
 * wrong without failing their request: an email not sent, a photo not stored.
 */
export interface Logger {
  /** Something failed and was absorbed; `cause` is the error caught, if any. */
  error(event: string, cause?: unknown): void
  /** Something expected, but worth watching, such as an exhausted sign-in budget. */
  warn(event: string): void
}
