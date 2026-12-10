'use server'
import 'server-only'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { settleButtonWrite, settleWrite } from '@/app/actions/write-guards'
import { requireCurrentUser } from '@/infrastructure/auth/current-user'
import { container } from '@/infrastructure/di/container'
import { failed, succeeded, type FormState } from '@/presentation/forms/form-state'
import {
  computeSuggestionsMessage,
  CROSS_TREE_ERRORS,
  TOO_MANY_COMPUTATIONS_MESSAGE,
} from '@/presentation/messages/cross-tree-messages'
import {
  RESULT_PARAM,
  type ConnectionRequestResult,
  type SuggestionResult,
} from '@/presentation/schemas/cross-tree-review-schema'

type SuggestionTarget = { readonly treeId: string; readonly suggestionId: string }
type ConnectionRequestTarget = { readonly treeId: string; readonly connectionRequestId: string }

/** Bound to its tree by the suggestions page; the button stays after a recompute, so the result
 * is shown inline rather than through a redirect (unlike accept/reject below). */
export async function computeSuggestionsAction(treeId: string): Promise<FormState> {
  const currentUser = await requireCurrentUser()
  const allowed = await container.allowsAttempt([
    { policy: 'computeSuggestionsByUser', subject: currentUser.id },
  ])
  if (!allowed) return failed(TOO_MANY_COMPUTATIONS_MESSAGE)

  return settleWrite(
    () => container.computeSuggestions().execute({ treeId, viewerId: currentUser.id }),
    CROSS_TREE_ERRORS,
    (computed) => {
      revalidatePath(`/tree/${treeId}/suggestions`)
      return succeeded(computeSuggestionsMessage(computed))
    },
  )
}

/** Bound to its tree and suggestion by the list; the accepted row leaves the NEW list this same
 * request revalidates — the confirmation lives in the redirect's query param instead. */
export async function acceptSuggestionAction(target: SuggestionTarget): Promise<FormState> {
  return settleButtonWrite(
    (viewerId) => container.acceptSuggestion().execute({ ...target, viewerId }),
    CROSS_TREE_ERRORS,
    () => suggestionResolved(target.treeId, 'accepted'),
  )
}

/** Same reasoning as `acceptSuggestionAction`. */
export async function rejectSuggestionAction(target: SuggestionTarget): Promise<FormState> {
  return settleButtonWrite(
    (viewerId) => container.rejectSuggestion().execute({ ...target, viewerId }),
    CROSS_TREE_ERRORS,
    () => suggestionResolved(target.treeId, 'rejected'),
  )
}

/** Bound to its tree and request by the list; the approved row leaves the PENDING list this same
 * request revalidates — same reasoning as `acceptSuggestionAction`. */
export async function approveConnectionRequestAction(
  target: ConnectionRequestTarget,
): Promise<FormState> {
  return settleButtonWrite(
    (viewerId) => container.approveConnectionRequest().execute({ ...target, viewerId }),
    CROSS_TREE_ERRORS,
    () => {
      revalidatePath(`/tree/${target.treeId}/links`)
      return connectionRequestResolved(target.treeId, 'approved')
    },
  )
}

/** Same reasoning as `approveConnectionRequestAction`. */
export async function refuseConnectionRequestAction(
  target: ConnectionRequestTarget,
): Promise<FormState> {
  return settleButtonWrite(
    (viewerId) => container.refuseConnectionRequest().execute({ ...target, viewerId }),
    CROSS_TREE_ERRORS,
    () => connectionRequestResolved(target.treeId, 'refused'),
  )
}

function suggestionResolved(treeId: string, result: SuggestionResult): never {
  revalidatePath(`/tree/${treeId}/suggestions`)
  redirect(`/tree/${treeId}/suggestions?${RESULT_PARAM}=${result}`)
}

function connectionRequestResolved(treeId: string, result: ConnectionRequestResult): never {
  revalidatePath(`/tree/${treeId}/connection-requests`)
  redirect(`/tree/${treeId}/connection-requests?${RESULT_PARAM}=${result}`)
}
