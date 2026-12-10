import 'server-only'
import type { NextResponse } from 'next/server'
import { whenWritesEnabled } from '@/app/actions/write-guards'
import { fresh, refused } from '@/app/api/api-responses'
import type { Result } from '@/core/shared/result'
import { currentUserOrNull } from '@/infrastructure/auth/current-user'
import { container } from '@/infrastructure/di/container'
import type { RateLimitPolicyName } from '@/infrastructure/rate-limiting/rate-limit-policies'

type Viewer = { readonly ok: true; readonly id: string }
type Turned = { readonly ok: false; readonly response: NextResponse }

/** The signed-in viewer, charged one attempt of `policy`; otherwise the answer turning them away. */
export async function viewerWithin(policy: RateLimitPolicyName): Promise<Viewer | Turned> {
  const currentUser = await currentUserOrNull()
  if (!currentUser) return { ok: false, response: refused('unauthenticated', 401) }
  const allowed = await container.allowsAttempt([{ policy, subject: currentUser.id }])
  if (!allowed) return { ok: false, response: refused('too_many_requests', 429) }
  return { ok: true, id: currentUser.id }
}

/** Answers a write: the switched-off writes of this environment (ADR 0005), its refusal, or `body`. */
export async function answerWrite<V, K extends string>(
  write: () => Promise<Result<V, { readonly kind: K }>>,
  body: (value: V) => unknown,
): Promise<NextResponse> {
  const result = await whenWritesEnabled(write)
  if (!result) return refused('writes_disabled', 503)
  if (!result.ok) return refused(result.error.kind, 403)
  return fresh(body(result.value))
}
