import 'server-only'
import { answerWrite, viewerWithin } from '@/app/api/api-guards'
import { container } from '@/infrastructure/di/container'

type RouteParams = { readonly params: Promise<{ id: string }> }

/**
 * Runs the cross-tree matching algorithm for this tree (module: graph tools parity) — triggered
 * from the floating "Connexions" panel's "Chercher des connexions" button, in place of the full
 * page's `computeSuggestionsAction`. The client reloads `/connections` right after to pick up the
 * freshly written suggestions, exactly like the legacy app's `handleCompute`.
 */
export async function POST(_request: Request, { params }: RouteParams) {
  const { id: treeId } = await params
  const viewer = await viewerWithin('computeSuggestionsByUser')
  if (!viewer.ok) return viewer.response

  return answerWrite(
    () => container.computeSuggestions().execute({ treeId, viewerId: viewer.id }),
    ({ computed }) => ({ computed }),
  )
}
