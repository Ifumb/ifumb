import 'server-only'
import { viewerWithin } from '@/app/api/api-guards'
import { fresh, notFound } from '@/app/api/api-responses'
import type { CrossTreeBranch } from '@/core/use-cases/get-cross-tree-branch'
import { configuredMemberPhotoSource } from '@/infrastructure/config/member-photos'
import { container } from '@/infrastructure/di/container'
import { toMergedFamilyGraphViewModel } from '@/presentation/graph/layout-family-graph'

type RouteParams = { readonly params: Promise<{ id: string }> }

/**
 * The local graph plus every requested foreign branch, already merged and laid out (module 3.3) —
 * mirrors `/api/notifications/unread-count`: session checked here, never cached, client-triggered.
 * reason: layout stays server-side only (the invariant the whole graph pipeline already relies
 * on), so toggling a branch means a fresh request here rather than relaying out in the browser.
 */
export async function GET(request: Request, { params }: RouteParams) {
  const { id: treeId } = await params
  const viewer = await viewerWithin('crossTreeBranchByUser')
  if (!viewer.ok) return viewer.response

  const linkIds = new URL(request.url).searchParams.getAll('linkId')
  const graphResult = await container.getFamilyGraph().execute({ treeId, viewerId: viewer.id })
  if (!graphResult.ok) return notFound()

  const branches: CrossTreeBranch[] = []
  for (const linkId of linkIds) {
    const branchResult = await container
      .getCrossTreeBranch()
      .execute({ treeId, viewerId: viewer.id, linkId })
    if (!branchResult.ok) return notFound()
    branches.push(branchResult.value)
  }

  const linksResult = await container.listCrossTreeLinks().execute({ treeId, viewerId: viewer.id })
  const links = linksResult.ok ? linksResult.value : []

  const merged = toMergedFamilyGraphViewModel(
    graphResult.value,
    links,
    branches,
    configuredMemberPhotoSource(),
  )
  return fresh(merged)
}
