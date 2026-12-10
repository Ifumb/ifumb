import 'server-only'
import { viewerWithin } from '@/app/api/api-guards'
import { fresh, refused } from '@/app/api/api-responses'
import { container } from '@/infrastructure/di/container'
import { toCrossTreeLinkItems } from '@/presentation/mappers/cross-tree-link-view-models'
import { toSuggestionItems } from '@/presentation/mappers/suggestion-view-models'

type RouteParams = { readonly params: Promise<{ id: string }> }

/**
 * Suggestions and established links for the floating "Connexions" panel (module: graph tools
 * parity) — mirrors the legacy app's `loadCrossTreeData`: both lists are read together every time
 * the panel opens, independently of whether a computation has just run.
 */
export async function GET(_request: Request, { params }: RouteParams) {
  const { id: treeId } = await params
  const viewer = await viewerWithin('graphConnectionsByUser')
  if (!viewer.ok) return viewer.response

  const reader = { treeId, viewerId: viewer.id }
  const [suggestions, links] = await Promise.all([
    container.getSuggestions().execute(reader),
    container.listCrossTreeLinks().execute(reader),
  ])
  if (!suggestions.ok) return refused(suggestions.error.kind, 403)
  if (!links.ok) return refused(links.error.kind, 403)

  return fresh({
    suggestions: toSuggestionItems(suggestions.value),
    links: toCrossTreeLinkItems(treeId, links.value),
  })
}
