import 'server-only'
import { viewerWithin } from '@/app/api/api-guards'
import { fresh, notFound } from '@/app/api/api-responses'
import { configuredMemberPhotoSource } from '@/infrastructure/config/member-photos'
import { container } from '@/infrastructure/di/container'
import { toLineagePivotViewModel } from '@/presentation/graph/family-graph-view-models'
import { toFamilyGraphViewModel } from '@/presentation/graph/layout-family-graph'
import { MAX_LINEAGE_GENERATIONS } from '@/presentation/schemas/graph-view-schema'

type RouteParams = { readonly params: Promise<{ id: string }> }

/**
 * The graph scoped to one member's lineage, or the whole tree without `member`, already laid out —
 * mirrors `/api/tree/[id]/graph/branch`: session checked here, never cached, client-triggered.
 * reason: layout stays server-side only (the invariant the whole graph pipeline already relies
 * on), so moving the pivot's generation window means a fresh request here rather than relaying
 * out in the browser the way the legacy "pivot" view did.
 */
export async function GET(request: Request, { params }: RouteParams) {
  const { id: treeId } = await params
  const viewer = await viewerWithin('graphLineageByUser')
  if (!viewer.ok) return viewer.response

  const searchParams = new URL(request.url).searchParams
  const memberId = searchParams.get('member')
  const graphResult = await container.getFamilyGraph().execute({
    treeId,
    viewerId: viewer.id,
    ...(memberId
      ? {
          lineage: {
            memberId,
            ancestors: generations(searchParams, 'up'),
            descendants: generations(searchParams, 'down'),
          },
        }
      : {}),
  })
  if (!graphResult.ok) return notFound()

  const linksResult = await container.listCrossTreeLinks().execute({ treeId, viewerId: viewer.id })
  const links = linksResult.ok ? linksResult.value : []

  const graph = toFamilyGraphViewModel(graphResult.value, configuredMemberPhotoSource(), links)
  const pivot = toLineagePivotViewModel(treeId, graphResult.value.lineage)
  return fresh({ graph, pivot })
}

function generations(searchParams: URLSearchParams, key: 'up' | 'down'): number {
  const raw = Number.parseInt(searchParams.get(key) ?? '', 10)
  if (!Number.isInteger(raw) || raw < 0) return 0
  return Math.min(raw, MAX_LINEAGE_GENERATIONS)
}
