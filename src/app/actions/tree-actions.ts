'use server'
import 'server-only'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { acceptWrite, settleWrite } from '@/app/actions/write-guards'
import { ok } from '@/core/shared/result'
import { container } from '@/infrastructure/di/container'
import { succeeded, type FormState } from '@/presentation/forms/form-state'
import { TREE_DELETION_FORM } from '@/presentation/forms/tree-deletion-form'
import { TREE_FORM_FIELDS } from '@/presentation/forms/tree-form'
import { DASHBOARD_AFTER_DELETION } from '@/presentation/mappers/tree-deletion-view-models'
import { NOTHING_TO_SAVE_MESSAGE } from '@/presentation/messages/common-messages'
import { DELETE_TREE_ERRORS } from '@/presentation/messages/tree-deletion-messages'
import { TREE_UPDATED_MESSAGE, UPDATE_TREE_ERRORS } from '@/presentation/messages/tree-messages'
import { treeFormSchema } from '@/presentation/schemas/tree-form-schema'

const TREE_FORM = { schema: treeFormSchema, entries: TREE_FORM_FIELDS.map(({ name }) => name) }

/** Creating a tree is never refused once its entries are valid. */
const NO_REFUSAL = {} as const

export async function createTreeAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const accepted = await acceptWrite(formData, TREE_FORM)
  if (!accepted.ok) return accepted.state

  const { data, viewerId, values } = accepted
  return settleWrite(
    async () => ok(await container.createTree().execute({ ownerId: viewerId, ...data })),
    NO_REFUSAL,
    ({ treeId }) => {
      revalidatePath('/dashboard')
      redirect(`/tree/${treeId}`)
    },
    values,
  )
}

/** Bound to its tree by the settings page; ownership is checked again by the use case. */
export async function updateTreeAction(
  treeId: string,
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const accepted = await acceptWrite(formData, TREE_FORM)
  if (!accepted.ok) return accepted.state

  const { data, viewerId, values } = accepted
  return settleWrite(
    () => container.updateTree().execute({ treeId, viewerId, ...data }),
    UPDATE_TREE_ERRORS,
    ({ changed }) => {
      if (!changed) return succeeded(NOTHING_TO_SAVE_MESSAGE)
      revalidatePath(`/tree/${treeId}`)
      revalidatePath('/dashboard')
      return succeeded(TREE_UPDATED_MESSAGE)
    },
    values,
  )
}

/**
 * Bound to its tree by the deletion page. The use case checks ownership and the typed name again:
 * a locked button in the page is a help, never the guard.
 */
export async function deleteTreeAction(
  treeId: string,
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const accepted = await acceptWrite(formData, TREE_DELETION_FORM)
  if (!accepted.ok) return accepted.state

  const { data, viewerId, values } = accepted
  return settleWrite(
    () => container.deleteTree().execute({ treeId, viewerId, confirmation: data.confirmation }),
    DELETE_TREE_ERRORS,
    () => {
      revalidatePath('/dashboard')
      redirect(DASHBOARD_AFTER_DELETION)
    },
    values,
  )
}
