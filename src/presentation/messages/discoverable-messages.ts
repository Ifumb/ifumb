import type { ToggleMemberDiscoverableError } from '@/core/use-cases/toggle-member-discoverable'
import {
  MEMBER_GONE_MESSAGE,
  OWNER_OR_CLAIMANT_ONLY_MESSAGE,
  TREE_ACCESS_ERRORS,
} from '@/presentation/messages/common-messages'

export const MEMBER_MADE_DISCOVERABLE_MESSAGE =
  'Membre rendu découvrable dans la recherche globale.'
export const MEMBER_MADE_UNDISCOVERABLE_MESSAGE = 'Membre retiré de la recherche globale.'

export const TOGGLE_DISCOVERABLE_ERRORS: Readonly<
  Record<ToggleMemberDiscoverableError['kind'], string>
> = {
  ...TREE_ACCESS_ERRORS,
  MEMBER_NOT_FOUND: MEMBER_GONE_MESSAGE,
  MEMBER_EDIT_FORBIDDEN: OWNER_OR_CLAIMANT_ONLY_MESSAGE,
}
