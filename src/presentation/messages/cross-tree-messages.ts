import type { AcceptSuggestionError } from '@/core/use-cases/accept-suggestion'
import type { ApproveConnectionRequestError } from '@/core/use-cases/approve-connection-request'
import type { ComputeSuggestionsResult } from '@/core/use-cases/compute-suggestions'
import type { RefuseConnectionRequestError } from '@/core/use-cases/refuse-connection-request'
import type { RejectSuggestionError } from '@/core/use-cases/reject-suggestion'
import type { TreeContributionError } from '@/core/use-cases/tree-contribution-access'
import type { TreeManagementError } from '@/core/use-cases/tree-management-access'
import type { TreeReadError } from '@/core/use-cases/tree-read-access'
import { TREE_ACCESS_ERRORS } from '@/presentation/messages/common-messages'
import type {
  ConnectionRequestResult,
  SuggestionResult,
} from '@/presentation/schemas/cross-tree-review-schema'

export const TOO_MANY_COMPUTATIONS_MESSAGE =
  'Trop de calculs en peu de temps. Patientez avant de réessayer.'
export const SUGGESTION_RESULT_MESSAGES: Readonly<Record<SuggestionResult, string>> = {
  accepted:
    'Correspondance acceptée : demande de connexion envoyée au propriétaire de l’arbre cible.',
  rejected: 'Suggestion rejetée.',
}

export const CONNECTION_REQUEST_RESULT_MESSAGES: Readonly<Record<ConnectionRequestResult, string>> =
  {
    approved: 'Demande de connexion approuvée : le lien entre les deux arbres est établi.',
    refused: 'Demande de connexion refusée.',
  }

export function computeSuggestionsMessage(result: ComputeSuggestionsResult): string {
  return result.computed === 0
    ? 'Aucune nouvelle correspondance trouvée.'
    : `${result.computed} correspondance(s) trouvée(s).`
}

type CrossTreeErrorKind =
  | TreeReadError['kind']
  | TreeContributionError['kind']
  | TreeManagementError['kind']
  | AcceptSuggestionError['kind']
  | RejectSuggestionError['kind']
  | ApproveConnectionRequestError['kind']
  | RefuseConnectionRequestError['kind']

export const CROSS_TREE_ERRORS: Readonly<Record<CrossTreeErrorKind, string>> = {
  ...TREE_ACCESS_ERRORS,
  TREE_CONTRIBUTION_FORBIDDEN:
    'Seuls le propriétaire de l’arbre et ses éditeurs peuvent gérer les suggestions.',
  TREE_MANAGEMENT_FORBIDDEN:
    'Seul le propriétaire de l’arbre peut gérer les demandes de connexion.',
  SUGGESTION_NOT_FOUND: 'Cette suggestion n’existe plus.',
  SUGGESTION_ALREADY_RESOLVED: 'Cette suggestion a déjà été traitée.',
  CONNECTION_REQUEST_NOT_FOUND: 'Cette demande de connexion n’existe plus.',
  CONNECTION_REQUEST_ALREADY_RESOLVED: 'Cette demande de connexion a déjà été traitée.',
  CONNECTION_REQUEST_EXPIRED: 'Cette demande de connexion a expiré.',
}
