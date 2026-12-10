import { afterEach, describe, expect, it, vi } from 'vitest'
import { ConsoleLogger, logLine } from '@/infrastructure/logging/console-logger'

describe('logLine', () => {
  it('writes one JSON object with the level and the event', () => {
    expect(JSON.parse(logLine('warn', 'Sign-in refused'))).toEqual({
      level: 'warn',
      event: 'Sign-in refused',
    })
  })

  it('keeps the name, message and stack of an error cause', () => {
    const cause = new TypeError('fetch failed')

    expect(JSON.parse(logLine('error', 'Email could not be sent', cause))).toEqual({
      level: 'error',
      event: 'Email could not be sent',
      cause: { name: 'TypeError', message: 'fetch failed', stack: cause.stack },
    })
  })

  it('describes a cause that is not an error by its text', () => {
    expect(JSON.parse(logLine('error', 'Rejected', 'quota')).cause).toEqual({ message: 'quota' })
  })
})

describe('ConsoleLogger', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('prints errors on the error stream and warnings on the warning stream', () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const warnings = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const logger = new ConsoleLogger()

    logger.error('Photo could not be stored')
    logger.warn('Budget exhausted')

    expect(errors).toHaveBeenCalledWith(logLine('error', 'Photo could not be stored'))
    expect(warnings).toHaveBeenCalledWith(logLine('warn', 'Budget exhausted'))
  })
})
