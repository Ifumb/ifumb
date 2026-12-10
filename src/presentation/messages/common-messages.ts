/** Where a message is shown: on a field, or as the form-level message when `field` is absent. */
export type MessagePlacement = { readonly field?: string; readonly message: string }

export const SESSION_EXPIRED_MESSAGE = 'Votre session a expiré. Reconnectez-vous puis réessayez.'
export const TREE_GONE_MESSAGE = 'Cet arbre n’existe plus.'
export const TREE_ACCESS_LOST_MESSAGE = 'Vous n’avez plus accès à cet arbre.'
export const MEMBER_GONE_MESSAGE = 'Ce membre n’existe plus.'
export const NOTHING_TO_SAVE_MESSAGE = 'Aucune modification à enregistrer.'
export const PROPOSAL_SENT_MESSAGE =
  'Proposition envoyée au propriétaire de l’arbre, en attente de sa validation.'
export const OWNER_OR_CLAIMANT_ONLY_MESSAGE =
  'Seul le propriétaire, ou le compte qui a revendiqué cette fiche, peut changer ce réglage.'

export const TOO_MANY_WRITES_MESSAGE =
  'Trop de modifications en peu de temps. Patientez quelques minutes avant de réessayer.'
export const WRITES_DISABLED_MESSAGE =
  'Les enregistrements sont désactivés sur cet environnement : aucune donnée n’a été modifiée.'

export const UNEXPECTED_ERROR_MESSAGE = 'Erreur inattendue.'
export const COMPUTATION_FAILED_MESSAGE = 'Erreur lors du calcul. Réessayez.'

/** The refusals of every use case that first opens a tree for its viewer. */
export const TREE_ACCESS_ERRORS = {
  TREE_NOT_FOUND: TREE_GONE_MESSAGE,
  AUTHENTICATION_REQUIRED: SESSION_EXPIRED_MESSAGE,
  ACCESS_DENIED: TREE_ACCESS_LOST_MESSAGE,
} as const

/** The same messages, shown at the form level rather than on a field. */
export function formLevel<K extends string>(
  messages: Readonly<Record<K, string>>,
): Readonly<Record<K, MessagePlacement>> {
  const entries = Object.entries<string>(messages).map(([kind, message]) => [kind, { message }])
  return Object.fromEntries(entries) as Record<K, MessagePlacement>
}
