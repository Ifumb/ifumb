import type { CreateMemberError } from '@/core/use-cases/create-member'
import type { MemberWriteError } from '@/core/use-cases/member-write-access'
import type { UpdateMemberError } from '@/core/use-cases/update-member'
import {
  formLevel,
  MEMBER_GONE_MESSAGE,
  TREE_ACCESS_ERRORS,
  type MessagePlacement,
} from '@/presentation/messages/common-messages'

const OWNER_ONLY = 'Seul le propriétaire de l’arbre peut ajouter ou supprimer un membre.'

const DEATH_BEFORE_BIRTH: MessagePlacement = {
  field: 'deathDate',
  message: 'La date de décès ne peut pas précéder la date de naissance',
}

export const CREATE_MEMBER_ERRORS: Readonly<Record<CreateMemberError['kind'], MessagePlacement>> = {
  ...formLevel(TREE_ACCESS_ERRORS),
  MEMBER_MANAGEMENT_FORBIDDEN: { message: OWNER_ONLY },
  DEATH_BEFORE_BIRTH,
}

/** Why a member could not be deleted, or edited before its own checks. */
export const MEMBER_WRITE_ERRORS: Readonly<Record<MemberWriteError['kind'], MessagePlacement>> = {
  ...formLevel(TREE_ACCESS_ERRORS),
  MEMBER_NOT_FOUND: { message: MEMBER_GONE_MESSAGE },
  MEMBER_EDIT_FORBIDDEN: { message: 'Vous ne pouvez pas modifier ce membre.' },
  MEMBER_MANAGEMENT_FORBIDDEN: { message: OWNER_ONLY },
}

export const UPDATE_MEMBER_ERRORS: Readonly<Record<UpdateMemberError['kind'], MessagePlacement>> = {
  ...MEMBER_WRITE_ERRORS,
  DEATH_BEFORE_BIRTH,
}
