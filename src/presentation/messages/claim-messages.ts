import type { ClaimMemberError } from '@/core/use-cases/claim-member'
import { MEMBER_GONE_MESSAGE, TREE_ACCESS_ERRORS } from '@/presentation/messages/common-messages'

export const CLAIM_ERRORS: Readonly<Record<ClaimMemberError['kind'], string>> = {
  ...TREE_ACCESS_ERRORS,
  MEMBER_NOT_FOUND: MEMBER_GONE_MESSAGE,
  ALREADY_CLAIMED: 'Cette fiche a déjà été revendiquée par quelqu’un d’autre.',
  ALREADY_CLAIMED_ELSEWHERE: 'Vous avez déjà revendiqué une fiche dans un autre arbre.',
}
