import 'server-only'
import type { Page } from '@/core/shared/page'
import type { PageRequest } from '@/core/shared/value-objects/page-request'
import type {
  IndexablePublicTree,
  PublicTreeCriteria,
  PublicTreeSummary,
  RawCulturalValues,
} from '@/core/use-cases/explore-views'

/** Read side of the trees anyone may browse: public and not archived. */
export interface PublicTreeCatalog {
  /** Matching trees, most recently created first; every criterion given must hold. */
  search(criteria: PublicTreeCriteria, page: PageRequest): Promise<Page<PublicTreeSummary>>
  /** Tribes and ethnicities recorded on the members of all public trees. */
  culturalValues(): Promise<RawCulturalValues>
  /** The public tree with this id; null when it does not exist, is not public or is archived. */
  findPublicTree(treeId: string): Promise<PublicTreeSummary | null>
  /** Every public tree with its unmasked members, most recently changed tree first. */
  indexableTrees(): Promise<readonly IndexablePublicTree[]>
}
