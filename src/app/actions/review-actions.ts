'use server'
import 'server-only'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { acceptWrite, settleButtonWrite, settleWrite } from '@/app/actions/write-guards'
import { container } from '@/infrastructure/di/container'
import type { FormState } from '@/presentation/forms/form-state'
import { REVIEW_ERRORS } from '@/presentation/messages/pending-change-messages'
import { bulkReviewQuery } from '@/presentation/schemas/bulk-review-result'
import {
  RESULT_PARAM,
  REVIEW_COMMENT_ENTRIES,
  reviewCommentSchema,
  type ReviewResult,
} from '@/presentation/schemas/review-schema'

type ReviewTarget = { readonly treeId: string; readonly pendingChangeId: string }

const COMMENT_FORM = { schema: reviewCommentSchema, entries: REVIEW_COMMENT_ENTRIES }

/**
 * Bound to its tree and proposal by the list; only the owner reaches this far.
 * reason: redirects on success, rather than returning a message through `useActionState` — the
 * approved item leaves the PENDING list this same request revalidates, so a message attached to
 * it would never survive to be announced. The query param carries it instead, read by the page.
 */
export async function approvePendingChangeAction(target: ReviewTarget): Promise<FormState> {
  return settleButtonWrite(
    (viewerId) => container.approvePendingChange().execute({ ...target, viewerId }),
    REVIEW_ERRORS,
    () => reviewed(target.treeId, 'approved'),
  )
}

/** Bound to its tree and proposal by the list; the comment is optional. Same reason as above. */
export async function rejectPendingChangeAction(
  target: ReviewTarget,
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const accepted = await acceptWrite(formData, COMMENT_FORM)
  if (!accepted.ok) return accepted.state

  const { data, viewerId, values } = accepted
  return settleWrite(
    () => container.rejectPendingChange().execute({ ...target, viewerId, comment: data.comment }),
    REVIEW_ERRORS,
    () => reviewed(target.treeId, 'rejected'),
    values,
  )
}

/** Bound to its tree and the chosen decision by the confirmation page. */
export async function reviewAllPendingChangesAction(
  target: { readonly treeId: string; readonly decision: 'APPROVED' | 'REJECTED' },
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const accepted = await acceptWrite(formData, COMMENT_FORM)
  if (!accepted.ok) return accepted.state

  const { data, viewerId, values } = accepted
  return settleWrite(
    () =>
      container.reviewAllPendingChanges().execute({ ...target, viewerId, comment: data.comment }),
    REVIEW_ERRORS,
    (summary) => {
      // reason: la navigation peut remonter le composant ; la confirmation doit survivre dans l’URL.
      revalidatePath(`/tree/${target.treeId}`, 'layout')
      redirect(`/tree/${target.treeId}/pending?${bulkReviewQuery(summary)}`)
    },
    values,
  )
}

function reviewed(treeId: string, result: ReviewResult): never {
  revalidatePath(`/tree/${treeId}`, 'layout')
  redirect(`/tree/${treeId}/pending?${RESULT_PARAM}=${result}`)
}
