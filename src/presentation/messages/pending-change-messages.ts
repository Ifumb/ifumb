import type { ApprovePendingChangeError } from '@/core/use-cases/approve-pending-change'
import type { RejectPendingChangeError } from '@/core/use-cases/reject-pending-change'
import {
  formLevel,
  TREE_ACCESS_ERRORS,
  type MessagePlacement,
} from '@/presentation/messages/common-messages'
import type { ReviewResult } from '@/presentation/schemas/review-schema'

export const REVIEW_RESULT_MESSAGES: Readonly<Record<ReviewResult, string>> = {
  approved: 'Modification approuvée et appliquée à l’arbre.',
  rejected: 'Modification rejetée.',
}

type ReviewErrorKind = ApprovePendingChangeError['kind'] | RejectPendingChangeError['kind']

/** Why a proposal could not be reviewed. */
export const REVIEW_ERRORS: Readonly<Record<ReviewErrorKind, MessagePlacement>> = {
  ...formLevel(TREE_ACCESS_ERRORS),
  REVIEW_FORBIDDEN: { message: 'Seul le propriétaire de l’arbre peut revoir les propositions.' },
  PENDING_CHANGE_NOT_FOUND: { message: 'Cette proposition n’existe plus.' },
  ALREADY_RESOLVED: { message: 'Cette proposition a déjà été traitée.' },
  CHANGE_OUTDATED: {
    message:
      'L’état de la fiche a changé depuis cette proposition : relisez-la avant de la traiter.',
  },
  PROPOSAL_UNREADABLE: {
    message: 'Cette proposition est illisible et ne peut pas être appliquée.',
  },
  DEATH_BEFORE_BIRTH: { message: 'La proposition indique un décès avant la naissance.' },
  PARENT_NOT_FOUND: { message: 'Un des parents proposés n’appartient plus à cet arbre.' },
  SAME_PARENT_TWICE: { message: 'La proposition indique deux fois le même parent.' },
  END_BEFORE_START: { message: 'La proposition indique une fin avant le début.' },
  FAMILY_CYCLE: { message: 'La proposition créerait un cycle dans la famille.' },
}

/** What a bulk review did, counted by outcome. */
export function bulkReviewSummaryMessage(summary: {
  readonly approved: number
  readonly rejected: number
  readonly skipped: number
}): string {
  const parts = [
    summary.approved > 0 ? `${summary.approved} approuvée(s)` : null,
    summary.rejected > 0 ? `${summary.rejected} rejetée(s)` : null,
    summary.skipped > 0 ? `${summary.skipped} ignorée(s) (dépassée(s) ou déjà traitée(s))` : null,
  ].filter(Boolean)
  return parts.length ? `${parts.join(', ')}.` : 'Aucune proposition à traiter.'
}
