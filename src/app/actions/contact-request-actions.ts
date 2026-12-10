'use server'
import 'server-only'
import { revalidatePath } from 'next/cache'
import { settleViewerWrite, settleWrite } from '@/app/actions/write-guards'
import { requireCurrentUser } from '@/infrastructure/auth/current-user'
import { container } from '@/infrastructure/di/container'
import { failed, readEntries, succeeded, type FormState } from '@/presentation/forms/form-state'
import {
  CONTACT_REQUEST_ERRORS,
  CONTACT_REQUEST_RESPONDED_MESSAGE,
  CONTACT_REQUEST_SENT_MESSAGE,
  CONTACT_REQUEST_WITHDRAWN_MESSAGE,
  TOO_MANY_CONTACT_REQUESTS_MESSAGE,
} from '@/presentation/messages/contact-request-messages'
import {
  CONTACT_REQUEST_ENTRIES,
  contactRequestSchema,
} from '@/presentation/schemas/contact-request-schema'

const CONTACT_REQUEST_FORM = { schema: contactRequestSchema, entries: CONTACT_REQUEST_ENTRIES }

/** Bound to its member by the search results; only a signed-in visitor may send one. */
export async function sendContactRequestAction(
  memberId: string,
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const currentUser = await requireCurrentUser()
  const parsed = readEntries(formData, CONTACT_REQUEST_FORM)
  if (!parsed.ok) return parsed.state
  const { values } = parsed

  const allowed = await container.allowsAttempt([
    { policy: 'contactRequestByUser', subject: currentUser.id },
  ])
  if (!allowed) return failed(TOO_MANY_CONTACT_REQUESTS_MESSAGE, values)

  return settleWrite(
    () =>
      container
        .sendContactRequest()
        .execute({ requesterId: currentUser.id, memberId, message: parsed.data.message }),
    CONTACT_REQUEST_ERRORS,
    () => {
      revalidatePath('/explore/members')
      return succeeded(CONTACT_REQUEST_SENT_MESSAGE)
    },
    values,
  )
}

/** Bound to its request by the inbox; only the concerned tree's owner may respond. */
export async function respondToContactRequestAction(
  contactRequestId: string,
  decision: 'ACCEPTED' | 'REFUSED',
): Promise<FormState> {
  return settleViewerWrite(
    (viewerId) =>
      container.respondToContactRequest().execute({ contactRequestId, viewerId, decision }),
    CONTACT_REQUEST_ERRORS,
    () => inboxChanged(CONTACT_REQUEST_RESPONDED_MESSAGE),
  )
}

/** Bound to its request by the outbox; only the requester may withdraw their own. */
export async function withdrawContactRequestAction(contactRequestId: string): Promise<FormState> {
  return settleViewerWrite(
    (viewerId) => container.withdrawContactRequest().execute({ contactRequestId, viewerId }),
    CONTACT_REQUEST_ERRORS,
    () => inboxChanged(CONTACT_REQUEST_WITHDRAWN_MESSAGE),
  )
}

function inboxChanged(message: string): FormState {
  revalidatePath('/contact-requests')
  return succeeded(message)
}
