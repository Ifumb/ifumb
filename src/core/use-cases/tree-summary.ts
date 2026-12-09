import 'server-only'
import type { TreeRole, TreeVisibility } from '@/core/entities/tree'
import type { PersonName, TreeListing } from '@/core/use-cases/ports/tree-reader'

/** A tree as the presentation layer may show it to one reader. */
export type TreeSummary = {
  readonly id: string
  readonly name: string
  readonly description: string | null
  readonly visibility: TreeVisibility
  readonly role: TreeRole
  readonly ownerName: PersonName
  readonly memberCount: number
  readonly updatedAt: Date
  /** Owned or joined through an invitation: the tree is among the reader's own trees. */
  readonly inViewerTrees: boolean
}

/**
 * Whether the reader owns the tree or joined it through an invitation, rather than reading it only
 * because it is public — a public tree gives its other readers the same `VIEWER` role.
 */
export function isInViewerTrees(listing: TreeListing, role: TreeRole): boolean {
  return role === 'OWNER' || listing.invitationRole !== undefined
}

export function toTreeSummary(listing: TreeListing, role: TreeRole): TreeSummary {
  const { tree } = listing
  return {
    id: tree.id.value,
    name: tree.name,
    description: tree.description,
    visibility: tree.visibility,
    role,
    ownerName: listing.ownerName,
    memberCount: listing.memberCount,
    updatedAt: tree.updatedAt,
    inViewerTrees: isInViewerTrees(listing, role),
  }
}
