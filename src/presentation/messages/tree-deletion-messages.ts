import type { DeleteTreeError } from '@/core/use-cases/delete-tree'
import type { TreeDeletionImpact } from '@/core/use-cases/get-tree-deletion-impact'
import { agreeWith } from '@/presentation/labels/tree-labels'
import { TREE_ACCESS_ERRORS, type MessagePlacement } from '@/presentation/messages/common-messages'

type Counted = Omit<TreeDeletionImpact, 'id' | 'name'>

/** What the owner reads before, while and after deleting a tree. */
export const TREE_DELETION_MESSAGES = {
  pageTitle: 'Supprimer l’arbre',
  breadcrumb: 'Supprimer l’arbre',
  title: (name: string) => `Supprimer définitivement « ${name} » ?`,
  lead: 'La suppression est immédiate et définitive. Une fois l’arbre supprimé, personne — ni vous, ni vos collaborateurs, ni l’équipe d’IFUMB — ne pourra le récupérer.',
  lossesTitle: 'Ce qui sera effacé',
  alwaysLost: [
    'L’historique des modifications, les propositions et les invitations en attente.',
    'Le lien de partage de l’arbre, qui ne mènera plus nulle part.',
  ],
  noExport:
    'IFUMB ne permet pas encore d’exporter un arbre. Si vous voulez en garder une trace, notez ce qui compte pour vous avant de continuer.',
  confirmTitle: 'Confirmer la suppression',
  acknowledge:
    'Je comprends que cet arbre et tout son contenu seront effacés définitivement, sans retour possible.',
  confirmation: (name: string) => `Pour confirmer, saisissez le nom de l’arbre : ${name}`,
  submit: 'Supprimer définitivement cet arbre',
  pending: 'Suppression en cours…',
  lockedHint:
    'Le bouton s’active quand la case est cochée et que le nom saisi correspond exactement.',
  cancel: 'Annuler et garder l’arbre',
  ownerOnly: 'Seul le propriétaire de l’arbre peut le supprimer.',
  deleted: 'L’arbre a été supprimé définitivement.',
  settingsTitle: 'Supprimer l’arbre',
  settingsLead:
    'Efface l’arbre, ses membres, ses photos et son historique. Cette action ne peut pas être annulée.',
  settingsLink: 'Supprimer cet arbre…',
  acknowledgeRequired: 'Cochez la case pour confirmer que vous avez compris.',
  confirmationRequired: 'Saisissez le nom de l’arbre pour confirmer.',
  nameMismatch: 'Le nom saisi ne correspond pas exactement au nom de l’arbre.',
} as const

/** One line per kind of loss the tree actually has, counted, in French agreement. */
export const TREE_DELETION_LOSSES: Readonly<Record<keyof Counted, (count: number) => string>> = {
  members: (count) =>
    `${count} ${agreeWith(count, 'membre, avec sa fiche', 'membres, avec leurs fiches')}.`,
  unions: (count) =>
    `${count} ${agreeWith(count, 'union, avec ses liens de parenté', 'unions, avec leurs liens de parenté')}.`,
  photos: (count) =>
    `${count} ${agreeWith(count, 'photo, effacée', 'photos, effacées')} de notre stockage.`,
  collaborators: (count) =>
    `${count} ${agreeWith(count, 'collaborateur perdra', 'collaborateurs perdront')} l’accès à l’arbre.`,
  crossTreeLinks: (count) =>
    `${count} ${agreeWith(count, 'lien avec une autre famille sera coupé', 'liens avec d’autres familles seront coupés')} ; leurs propriétaires ne seront pas prévenus.`,
}

export const DELETE_TREE_ERRORS: Readonly<
  Record<DeleteTreeError['kind'], string | MessagePlacement>
> = {
  ...TREE_ACCESS_ERRORS,
  TREE_MANAGEMENT_FORBIDDEN: TREE_DELETION_MESSAGES.ownerOnly,
  TREE_NAME_MISMATCH: { field: 'confirmation', message: TREE_DELETION_MESSAGES.nameMismatch },
}
