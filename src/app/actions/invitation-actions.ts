'use server'
import 'server-only'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { acceptWrite, settleViewerWrite, settleWrite } from '@/app/actions/write-guards'
import { requireCurrentUser } from '@/infrastructure/auth/current-user'
import { container } from '@/infrastructure/di/container'
import { readEntries, succeeded, type FormState } from '@/presentation/forms/form-state'
import {
  INVITATION_ERRORS,
  INVITATION_SENT_MESSAGE,
  ROLE_CHANGED_MESSAGE,
} from '@/presentation/messages/invitation-messages'
import {
  CHANGE_ROLE_ENTRIES,
  changeRoleSchema,
  INVITE_ENTRIES,
  inviteSchema,
} from '@/presentation/schemas/invitation-schema'

type CollaboratorTarget = { readonly treeId: string; readonly invitationId: string }

const INVITE_FORM = { schema: inviteSchema, entries: INVITE_ENTRIES }
const CHANGE_ROLE_FORM = { schema: changeRoleSchema, entries: CHANGE_ROLE_ENTRIES }

/** Bound to its tree by the collaborators page; only the owner may invite. */
export async function sendInvitationAction(
  treeId: string,
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const accepted = await acceptWrite(formData, INVITE_FORM)
  if (!accepted.ok) return accepted.state

  const { data, viewerId, values } = accepted
  return settleWrite(
    () => container.sendInvitation().execute({ treeId, viewerId, ...data }),
    INVITATION_ERRORS,
    () => collaboratorsChanged(treeId, INVITATION_SENT_MESSAGE),
    values,
  )
}

/** Bound to its invitation by the collaborators page; only the owner may change a role. */
export async function changeCollaboratorRoleAction(
  target: CollaboratorTarget,
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const currentUser = await requireCurrentUser()
  const parsed = readEntries(formData, CHANGE_ROLE_FORM)
  if (!parsed.ok) return parsed.state

  return settleWrite(
    () =>
      container
        .changeCollaboratorRole()
        .execute({ ...target, viewerId: currentUser.id, ...parsed.data }),
    INVITATION_ERRORS,
    () => collaboratorsChanged(target.treeId, ROLE_CHANGED_MESSAGE),
  )
}

/** Bound to its invitation by the confirmation page; only the owner may revoke. */
export async function revokeInvitationAction(target: CollaboratorTarget): Promise<FormState> {
  return settleViewerWrite(
    (viewerId) => container.revokeInvitation().execute({ ...target, viewerId }),
    INVITATION_ERRORS,
    () => {
      revalidatePath(`/tree/${target.treeId}/collaborators`)
      revalidatePath(`/tree/${target.treeId}`, 'layout')
      redirect(`/tree/${target.treeId}/collaborators`)
    },
  )
}

/** Bound to its token by the accept page; the account's email is checked again by the use case. */
export async function acceptInvitationAction(token: string): Promise<FormState> {
  return settleViewerWrite(
    (viewerId) =>
      container.respondToInvitation().execute({ token, viewerId, decision: 'ACCEPTED' }),
    INVITATION_ERRORS,
    ({ treeId }) => redirect(`/tree/${treeId}`),
  )
}

export async function rejectInvitationAction(token: string): Promise<FormState> {
  return settleViewerWrite(
    (viewerId) =>
      container.respondToInvitation().execute({ token, viewerId, decision: 'REJECTED' }),
    INVITATION_ERRORS,
    () => redirect('/dashboard'),
  )
}

function collaboratorsChanged(treeId: string, message: string): FormState {
  revalidatePath(`/tree/${treeId}/collaborators`)
  return succeeded(message)
}
