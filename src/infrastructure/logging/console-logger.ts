import 'server-only'
import type { Logger } from '@/core/use-cases/ports/logger'

type Level = 'error' | 'warn'

/**
 * One JSON line per event on the process output, which Vercel collects and lets the team filter
 * by `level` and `event`. reason: the only place allowed to call `console` (ESLint `no-console`).
 */
export class ConsoleLogger implements Logger {
  error(event: string, cause?: unknown): void {
    console.error(logLine('error', event, cause))
  }

  warn(event: string): void {
    console.warn(logLine('warn', event))
  }
}

export function logLine(level: Level, event: string, cause?: unknown): string {
  return JSON.stringify({ level, event, ...(cause === undefined ? {} : { cause: causeOf(cause) }) })
}

function causeOf(cause: unknown) {
  return cause instanceof Error
    ? { name: cause.name, message: cause.message, stack: cause.stack }
    : { message: String(cause) }
}

/** The logger of the whole server, shared by the container and by Auth.js's own hooks. */
export const appLogger: Logger = new ConsoleLogger()
