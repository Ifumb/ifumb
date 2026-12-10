import type { SetMemberVisibilityMaskError } from '@/core/use-cases/set-member-visibility-mask'
import {
  MEMBER_GONE_MESSAGE,
  OWNER_OR_CLAIMANT_ONLY_MESSAGE,
  TREE_ACCESS_ERRORS,
} from '@/presentation/messages/common-messages'

export const MEMBER_MASKED_MESSAGE = 'Dates, lieux, photo et biographie masqués pour le public.'
export const MEMBER_UNMASKED_MESSAGE = 'Fiche à nouveau visible en entier pour le public.'

export const SET_VISIBILITY_MASK_ERRORS: Readonly<
  Record<SetMemberVisibilityMaskError['kind'], string>
> = {
  ...TREE_ACCESS_ERRORS,
  MEMBER_NOT_FOUND: MEMBER_GONE_MESSAGE,
  MEMBER_EDIT_FORBIDDEN: OWNER_OR_CLAIMANT_ONLY_MESSAGE,
  MEMBER_IS_DECEASED: 'Le masquage ne concerne que les personnes vivantes.',
}
