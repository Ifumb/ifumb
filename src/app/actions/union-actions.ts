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
import type { UnionTarget } from '@/core/use-cases/union-write-access'
import { container } from '@/infrastructure/di/container'
import { succeeded, type FormState } from '@/presentation/forms/form-state'
import { UNION_FORM_ENTRIES } from '@/presentation/forms/union-form'
import {
  NOTHING_TO_SAVE_MESSAGE,
  PROPOSAL_SENT_MESSAGE,
} from '@/presentation/messages/common-messages'
import {
  ADD_UNION_CHILD_ERRORS,
  CREATE_UNION_ERRORS,
  REMOVE_UNION_CHILD_ERRORS,
  UNION_WRITE_ERRORS,
  UPDATE_UNION_ERRORS,
  childLinkedMessage,
  childUnlinkedMessage,
} from '@/presentation/messages/union-messages'
import {
  unionChildFormSchema,
  unionChildRemovalSchema,
  unionFormSchema,
} from '@/presentation/schemas/union-form-schema'

type UnionRef = PageTarget<UnionTarget>

const UNION_FORM = { schema: unionFormSchema, entries: UNION_FORM_ENTRIES }
const CHILD_FORM = { schema: unionChildFormSchema, entries: ['childId', 'filiation'] }
const REMOVAL_FORM = { schema: unionChildRemovalSchema, entries: ['childId'] }

const unionPath = ({ treeId, unionId }: UnionRef) => `/tree/${treeId}/union/${unionId}` as const

/** Bound to its tree by the page; the owner's role and every member are checked by the use case. */
export async function createUnionAction(
  treeId: string,
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const accepted = await acceptWrite(formData, UNION_FORM)
  if (!accepted.ok) return accepted.state

  const { data, viewerId, values } = accepted
  return settleWrite(
    () => container.createUnion().execute({ treeId, viewerId, ...data }),
    CREATE_UNION_ERRORS,
    ({ outcome }) => {
      revalidatePath(`/tree/${treeId}`, 'layout')
      if (outcome === 'proposed') return succeeded(PROPOSAL_SENT_MESSAGE)
      // reason: après création, retrouver le graphe actualisé comme dans le parcours legacy.
      redirect(`/tree/${treeId}`)
    },
    values,
  )
}

/** Bound to its union by the page; cycles and parents from elsewhere are refused by the use case. */
export async function updateUnionAction(
  target: UnionRef,
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const accepted = await acceptWrite(formData, UNION_FORM)
  if (!accepted.ok) return accepted.state

  const { data, viewerId, values } = accepted
  return settleWrite(
    () => container.updateUnion().execute({ ...target, viewerId, ...data }),
    UPDATE_UNION_ERRORS,
    (updated) => {
      if (updated.outcome === 'proposed') return succeeded(PROPOSAL_SENT_MESSAGE)
      if (!updated.changed) return succeeded(NOTHING_TO_SAVE_MESSAGE)
      revalidatePath(`/tree/${target.treeId}`, 'layout')
      redirect(unionPath(target))
    },
    values,
  )
}

/** Bound to its union by the confirmation page; only the owner may delete. */
export async function deleteUnionAction(target: UnionRef): Promise<FormState> {
  return settleButtonWrite(
    (viewerId) => container.deleteUnion().execute({ ...target, viewerId }),
    UNION_WRITE_ERRORS,
    ({ outcome }) => {
      revalidatePath(`/tree/${target.treeId}`, 'layout')
      if (outcome === 'proposed') return succeeded(PROPOSAL_SENT_MESSAGE)
      redirect(`/tree/${target.treeId}`)
    },
  )
}

/** Bound to its union; the chosen member comes from the form and is checked by the use case. */
export async function addUnionChildAction(
  target: UnionRef,
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const accepted = await acceptWrite(formData, CHILD_FORM)
  if (!accepted.ok) return accepted.state

  const { data, viewerId, values } = accepted
  return settleWrite(
    () => container.addUnionChild().execute({ ...target, viewerId, ...data }),
    ADD_UNION_CHILD_ERRORS,
    ({ childName }) => {
      revalidatePath(`/tree/${target.treeId}`, 'layout')
      return succeeded(childLinkedMessage(childName))
    },
    values,
  )
}

/** Bound to its union; the pressed button names the child, whose link is checked by the use case. */
export async function removeUnionChildAction(
  target: UnionRef,
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const accepted = await acceptWrite(formData, REMOVAL_FORM)
  if (!accepted.ok) return accepted.state

  const { data, viewerId } = accepted
  return settleWrite(
    () => container.removeUnionChild().execute({ ...target, viewerId, ...data }),
    REMOVE_UNION_CHILD_ERRORS,
    ({ childName }) => {
      revalidatePath(`/tree/${target.treeId}`, 'layout')
      return succeeded(childUnlinkedMessage(childName))
    },
  )
}
