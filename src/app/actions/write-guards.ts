import 'server-only'
import type { Result } from '@/core/shared/result'
import { requireCurrentUser } from '@/infrastructure/auth/current-user'
import { BusinessWritesDisabledError } from '@/infrastructure/config/business-writes'
import { container } from '@/infrastructure/di/container'
import {
  TOO_MANY_WRITES_MESSAGE,
  WRITES_DISABLED_MESSAGE,
  type MessagePlacement,
} from '@/presentation/messages/common-messages'
import {
  failed,
  failedAt,
  readEntries,
  type EntryForm,
  type FormState,
} from '@/presentation/forms/form-state'

type Values = Readonly<Record<string, string>>

/** What a page binds to an action: the viewer comes from the session, never from the page. */
export type PageTarget<T extends { readonly viewerId: string }> = Omit<T, 'viewerId'>

export type AcceptedWrite<T> = {
  readonly ok: true
  readonly data: T
  readonly viewerId: string
  /** The submitted text entries, echoed back when the write is refused later. */
  readonly values: Values
}

export type RefusedWrite = { readonly ok: false; readonly state: FormState }

/** What the person reads for each way a use case can refuse a write. */
export type Refusals<K extends string> = Readonly<Record<K, string | MessagePlacement>>

type Written<V, K extends string> = Promise<Result<V, { readonly kind: K }>>
type Respond<V> = (value: V) => FormState | Promise<FormState>

/** Charges one write to the user's budget, shared by every change made inside trees. */
export function withinWriteBudget(userId: string): Promise<boolean> {
  return container.allowsAttempt([{ policy: 'treeWriteByUser', subject: userId }])
}

/** The signed-in user, valid entries, then the write budget: nothing is stored before all pass. */
export async function acceptWrite<T>(
  formData: FormData,
  form: EntryForm<T>,
): Promise<AcceptedWrite<T> | RefusedWrite> {
  const currentUser = await requireCurrentUser()
  const read = readEntries(formData, form)
  if (!read.ok) return read
  if (!(await withinWriteBudget(currentUser.id))) {
    return { ok: false, state: failed(TOO_MANY_WRITES_MESSAGE, read.values) }
  }
  return { ...read, viewerId: currentUser.id }
}

/** Runs a write; null when this environment has business writes turned off (ADR 0005). */
export async function whenWritesEnabled<T>(write: () => Promise<T>): Promise<T | null> {
  try {
    return await write()
  } catch (error) {
    if (error instanceof BusinessWritesDisabledError) return null
    throw error
  }
}

/**
 * Runs a write and answers the form: its refusal, the switched-off writes of this environment
 * (ADR 0005), or `respond` with what was written. `respond` runs outside the guard, so a
 * `redirect()` it throws reaches Next.js untouched.
 */
export async function settleWrite<V, K extends string>(
  write: () => Written<V, K>,
  refusals: Refusals<K>,
  respond: Respond<V>,
  values?: Values,
): Promise<FormState> {
  const result = await whenWritesEnabled(write)
  if (!result) return failed(WRITES_DISABLED_MESSAGE, values)
  if (!result.ok) return failedAt(placementOf(refusals[result.error.kind]), values)
  return respond(result.value)
}

/** A write with no entries to validate, made by the signed-in user within their write budget. */
export async function settleButtonWrite<V, K extends string>(
  write: (viewerId: string) => Written<V, K>,
  refusals: Refusals<K>,
  respond: Respond<V>,
): Promise<FormState> {
  const { id: viewerId } = await requireCurrentUser()
  if (!(await withinWriteBudget(viewerId))) return failed(TOO_MANY_WRITES_MESSAGE)
  return settleWrite(() => write(viewerId), refusals, respond)
}

/** The same, for the few writes that never counted against the write budget. */
export async function settleViewerWrite<V, K extends string>(
  write: (viewerId: string) => Written<V, K>,
  refusals: Refusals<K>,
  respond: Respond<V>,
): Promise<FormState> {
  const { id: viewerId } = await requireCurrentUser()
  return settleWrite(() => write(viewerId), refusals, respond)
}

function placementOf(refusal: string | MessagePlacement): MessagePlacement {
  return typeof refusal === 'string' ? { message: refusal } : refusal
}
