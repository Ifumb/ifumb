import 'server-only'
import { viewerWithin } from '@/app/api/api-guards'
import { fresh, notFound, refused } from '@/app/api/api-responses'
import { container } from '@/infrastructure/di/container'
import { toKinshipResultViewModel } from '@/presentation/mappers/kinship-view-models'

type RouteParams = { readonly params: Promise<{ id: string }> }

/**
 * The kinship path between two members, computed server-side on every request (module: graph
 * tools parity) — mirrors `/api/tree/[id]/graph/lineage`: session checked here, never cached,
 * client-triggered from the floating "Chemin" panel instead of a page navigation.
 */
export async function GET(request: Request, { params }: RouteParams) {
  const { id: treeId } = await params
  const viewer = await viewerWithin('graphKinshipByUser')
  if (!viewer.ok) return viewer.response

  const searchParams = new URL(request.url).searchParams
  const firstId = searchParams.get('first')
  const secondId = searchParams.get('second')
  if (!firstId || !secondId) return refused('missing_member', 400)

  const result = await container
    .findKinship()
    .execute({ treeId, viewerId: viewer.id, firstId, secondId })
  if (!result.ok) return notFound()

  return fresh({ result: toKinshipResultViewModel(treeId, result.value) })
}
