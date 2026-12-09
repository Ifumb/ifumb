import 'server-only'
import type { PublicTreeSummary } from '@/core/use-cases/explore-views'
import type { PublicTreeCatalog } from '@/core/use-cases/ports/public-tree-catalog'

type GetPublicTreeSummaryDeps = { readonly catalog: PublicTreeCatalog }

/**
 * What anyone may learn about a tree without signing in, for its share card.
 * reason: returns null rather than a Result — a private, archived or unknown tree is simply not
 * public, and the caller shows the generic card without telling which case it was.
 */
export class GetPublicTreeSummaryUseCase {
  constructor(private readonly deps: GetPublicTreeSummaryDeps) {}

  execute(treeId: string): Promise<PublicTreeSummary | null> {
    return this.deps.catalog.findPublicTree(treeId)
  }
}
