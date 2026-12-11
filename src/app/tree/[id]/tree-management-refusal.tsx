import { notFound } from 'next/navigation'
import type { TreeManagementError } from '@/core/use-cases/tree-management-access'
import { PrivateTreeView } from '@/presentation/views/private-tree-view'
import { RestrictedTreeView } from '@/presentation/views/restricted-tree-view'

type TreeManagementRefusalProps = Readonly<{
  treeId: string
  error: TreeManagementError
  /** Why only the owner may do this, for a collaborator who is not the owner. */
  ownerOnly: string
}>

/** What a signed-in visitor sees on a page only the tree's owner may use. */
export function TreeManagementRefusal({ treeId, error, ownerOnly }: TreeManagementRefusalProps) {
  switch (error.kind) {
    case 'TREE_NOT_FOUND':
      notFound()
    case 'TREE_MANAGEMENT_FORBIDDEN':
      return (
        <RestrictedTreeView
          title="Réservé au propriétaire"
          treeHref={`/tree/${treeId}`}
          signedIn
          message={ownerOnly}
        />
      )
    default:
      return <PrivateTreeView treeId={treeId} signedIn />
  }
}
