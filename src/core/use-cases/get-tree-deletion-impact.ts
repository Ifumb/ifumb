import 'server-only'
import { ok, type Result } from '@/core/shared/result'
import { photoUrlsOf } from '@/core/use-cases/member-photo-files'
import type { CrossTreeLinkReader } from '@/core/use-cases/ports/cross-tree-link-reader'
import type { FamilyReader } from '@/core/use-cases/ports/family-reader'
import type { InvitationReader } from '@/core/use-cases/ports/invitation-reader'
import type { TreeReader } from '@/core/use-cases/ports/tree-reader'
import type { TreeReadInput } from '@/core/use-cases/tree-read-access'
import { manageableTree, type TreeManagementError } from '@/core/use-cases/tree-management-access'

/** What deleting a tree would erase, counted, so that its owner decides knowing it. */
export type TreeDeletionImpact = {
  readonly id: string
  readonly name: string
  readonly members: number
  readonly unions: number
  readonly photos: number
  /** People who joined the tree and would lose their access to it. */
  readonly collaborators: number
  /** Links to other families' trees that would be cut. */
  readonly crossTreeLinks: number
}

type GetTreeDeletionImpactDeps = {
  readonly trees: TreeReader
  readonly families: FamilyReader
  readonly invitations: InvitationReader
  readonly crossTreeLinks: CrossTreeLinkReader
}

/** Everything that would disappear with a tree, for its owner only. */
export class GetTreeDeletionImpactUseCase {
  constructor(private readonly deps: GetTreeDeletionImpactDeps) {}

  async execute(input: TreeReadInput): Promise<Result<TreeDeletionImpact, TreeManagementError>> {
    const access = await manageableTree(this.deps.trees, input)
    if (!access.ok) return access

    const { tree } = access.value.listing
    const [family, invitations, links] = await Promise.all([
      this.deps.families.loadFamily(tree.id),
      this.deps.invitations.listForTree(tree.id.value),
      this.deps.crossTreeLinks.listForTree(tree.id.value),
    ])
    return ok({
      id: tree.id.value,
      name: tree.name,
      members: family.members().length,
      unions: family.unions().length,
      photos: photoUrlsOf(family).length,
      collaborators: invitations.filter(({ invitation }) => invitation.status === 'ACCEPTED')
        .length,
      crossTreeLinks: links.length,
    })
  }
}
