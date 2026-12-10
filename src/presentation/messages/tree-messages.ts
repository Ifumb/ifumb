import type { UpdateTreeError } from '@/core/use-cases/update-tree'
import { TREE_ACCESS_ERRORS } from '@/presentation/messages/common-messages'

export const TREE_UPDATED_MESSAGE = 'Les modifications de l’arbre ont été enregistrées.'

export const UPDATE_TREE_ERRORS: Readonly<Record<UpdateTreeError['kind'], string>> = {
  ...TREE_ACCESS_ERRORS,
  TREE_MANAGEMENT_FORBIDDEN: 'Seul le propriétaire peut modifier cet arbre.',
}
