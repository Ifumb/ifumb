import 'server-only'
import { NextResponse } from 'next/server'

const NO_STORE = { 'Cache-Control': 'no-store' } as const

/** A body true at this instant only, for this caller only: never cached. */
export function fresh(body: unknown, status = 200): NextResponse {
  return NextResponse.json(body, { status, headers: NO_STORE })
}

export function refused(error: string, status: number): NextResponse {
  return NextResponse.json({ error }, { status })
}

export function notFound(): NextResponse {
  return refused('not_found', 404)
}

/** What the health probes answer: `ok` with 200, anything else with 503. */
export function probe(healthy: boolean): NextResponse {
  return healthy ? fresh({ status: 'ok' }) : fresh({ status: 'unavailable' }, 503)
}
