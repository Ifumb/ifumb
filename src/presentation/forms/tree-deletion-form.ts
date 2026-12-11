import { z } from 'zod'
import { TREE_DELETION_MESSAGES } from '@/presentation/messages/tree-deletion-messages'

export const TREE_DELETION_ACKNOWLEDGE_FIELD = 'acknowledged'
export const TREE_DELETION_CONFIRMATION_FIELD = 'confirmation'

/** A ticked checkbox is submitted as `on`; an unticked one is not submitted at all. */
const TICKED = 'on'

/** The deletion form, as submitted: the owner ticked the warning and typed something. */
export const treeDeletionSchema = z.object({
  [TREE_DELETION_ACKNOWLEDGE_FIELD]: z.literal(TICKED, {
    error: TREE_DELETION_MESSAGES.acknowledgeRequired,
  }),
  [TREE_DELETION_CONFIRMATION_FIELD]: z
    .string()
    .trim()
    .min(1, TREE_DELETION_MESSAGES.confirmationRequired),
})

/** Only the typed name comes back after a refusal: the warning must be ticked again. */
export const TREE_DELETION_FORM = {
  schema: treeDeletionSchema,
  entries: [TREE_DELETION_ACKNOWLEDGE_FIELD, TREE_DELETION_CONFIRMATION_FIELD],
  echoed: [TREE_DELETION_CONFIRMATION_FIELD],
} as const

/** Whether the form may be sent: ticked, and the name typed as the tree bears it. */
export function deletionReady(acknowledged: boolean, typed: string, treeName: string): boolean {
  return acknowledged && typed.trim() === treeName
}
