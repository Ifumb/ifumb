'use server'
import 'server-only'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import {
  acceptWrite,
  settleButtonWrite,
  settleWrite,
  type PageTarget,
} from '@/app/actions/write-guards'
import type { MemberTarget } from '@/core/use-cases/member-write-access'
import { container } from '@/infrastructure/di/container'
import { succeeded, type FormState } from '@/presentation/forms/form-state'
import { MEMBER_FORM_ENTRIES } from '@/presentation/forms/member-form'
import {
  NOTHING_TO_SAVE_MESSAGE,
  PROPOSAL_SENT_MESSAGE,
} from '@/presentation/messages/common-messages'
import {
  CREATE_MEMBER_ERRORS,
  MEMBER_WRITE_ERRORS,
  UPDATE_MEMBER_ERRORS,
} from '@/presentation/messages/member-messages'
import { memberFormSchema } from '@/presentation/schemas/member-form-schema'

const MEMBER_FORM = { schema: memberFormSchema, entries: MEMBER_FORM_ENTRIES }

/** Bound to its tree by the page; the owner's role is checked again by the use case. */
export async function createMemberAction(
  treeId: string,
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const accepted = await acceptWrite(formData, MEMBER_FORM)
  if (!accepted.ok) return accepted.state

  const { data: details, viewerId, values } = accepted
  return settleWrite(
    () => container.createMember().execute({ treeId, viewerId, ...details }),
    CREATE_MEMBER_ERRORS,
    ({ outcome }) => {
      revalidatePath(`/tree/${treeId}`, 'layout')
      if (outcome === 'proposed') return succeeded(PROPOSAL_SENT_MESSAGE)
      // reason: après création, retrouver le graphe actualisé comme dans le parcours legacy.
      redirect(`/tree/${treeId}`)
    },
    values,
  )
}

/** Bound to its tree and member by the page; the right to edit is checked again by the use case. */
export async function updateMemberAction(
  target: PageTarget<MemberTarget>,
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const accepted = await acceptWrite(formData, MEMBER_FORM)
  if (!accepted.ok) return accepted.state

  const { data: details, viewerId, values } = accepted
  return settleWrite(
    () => container.updateMember().execute({ ...target, viewerId, ...details }),
    UPDATE_MEMBER_ERRORS,
    (updated) => {
      if (updated.outcome === 'proposed') return succeeded(PROPOSAL_SENT_MESSAGE)
      if (!updated.changed) return succeeded(NOTHING_TO_SAVE_MESSAGE)
      revalidatePath(`/tree/${target.treeId}`, 'layout')
      redirect(`/tree/${target.treeId}/member/${target.memberId}`)
    },
    values,
  )
}

/** Bound to its tree and member by the confirmation page; only the owner may delete. */
export async function deleteMemberAction(target: PageTarget<MemberTarget>): Promise<FormState> {
  return settleButtonWrite(
    (viewerId) => container.deleteMember().execute({ ...target, viewerId }),
    MEMBER_WRITE_ERRORS,
    ({ outcome }) => {
      revalidatePath(`/tree/${target.treeId}`, 'layout')
      if (outcome === 'proposed') return succeeded(PROPOSAL_SENT_MESSAGE)
      redirect(`/tree/${target.treeId}`)
    },
  )
}
