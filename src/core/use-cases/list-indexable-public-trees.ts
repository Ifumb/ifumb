import 'server-only'
import type { IndexablePublicTree } from '@/core/use-cases/explore-views'
import type { PublicTreeCatalog } from '@/core/use-cases/ports/public-tree-catalog'

type ListIndexablePublicTreesDeps = { readonly catalog: PublicTreeCatalog }

/** Public trees and their unmasked members, the pages a search engine is invited to index. */
export class ListIndexablePublicTreesUseCase {
  constructor(private readonly deps: ListIndexablePublicTreesDeps) {}

  execute(): Promise<readonly IndexablePublicTree[]> {
    return this.deps.catalog.indexableTrees()
  }
}
