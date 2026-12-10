import 'server-only'
import { answerWrite, viewerWithin } from '@/app/api/api-guards'
import type { Result } from '@/core/shared/result'

type RouteParams = { readonly params: Promise<{ id: string; suggestionId: string }> }
type SuggestionInput = {
  readonly treeId: string
  readonly suggestionId: string
  readonly viewerId: string
}

/**
 * A decision on one suggestion from the floating "Connexions" panel — same use case and write
 * budget as the suggestions page's actions, but answered inline instead of redirecting there.
 */
export function suggestionDecision<V, K extends string>(
  decide: (input: SuggestionInput) => Promise<Result<V, { readonly kind: K }>>,
) {
  return async function POST(_request: Request, { params }: RouteParams) {
    const { id: treeId, suggestionId } = await params
    const viewer = await viewerWithin('treeWriteByUser')
    if (!viewer.ok) return viewer.response

    return answerWrite(
      () => decide({ treeId, suggestionId, viewerId: viewer.id }),
      () => ({ ok: true }),
    )
  }
}
