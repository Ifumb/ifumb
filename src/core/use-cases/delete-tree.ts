import 'server-only'
import { confirmsTreeDeletion } from '@/core/entities/tree'
import { err, ok, type Result } from '@/core/shared/result'
import { discardPhotoFile, photoUrlsOf } from '@/core/use-cases/member-photo-files'
import type { FamilyReader } from '@/core/use-cases/ports/family-reader'
import type { PhotoStorage } from '@/core/use-cases/ports/photo-storage'
import type { TreeReader } from '@/core/use-cases/ports/tree-reader'
import type { UnitOfWork } from '@/core/use-cases/ports/unit-of-work'
import { manageableTree, type TreeManagementError } from '@/core/use-cases/tree-management-access'

export type DeleteTreeInput = {
  readonly treeId: string
  readonly viewerId: string
  /** The tree's name, as its owner typed it to confirm. */
  readonly confirmation: string
}

export type DeleteTreeError = TreeManagementError | { readonly kind: 'TREE_NAME_MISMATCH' }

type DeleteTreeDeps = {
  readonly trees: TreeReader
  readonly families: FamilyReader
  readonly unitOfWork: UnitOfWork
  readonly storage: PhotoStorage | null
}

/**
 * The owner deletes a tree for good, once they typed its name: the tree and everything stored
 * under it, then its members' photo files.
 * reason: no history entry is written — it would be stored under the tree, and so erased with it;
 * the person asked for the tree to be gone, and nothing of it is kept.
 */
export class DeleteTreeUseCase {
  constructor(private readonly deps: DeleteTreeDeps) {}

  async execute(input: DeleteTreeInput): Promise<Result<object, DeleteTreeError>> {
    const { treeId, viewerId, confirmation } = input
    const access = await manageableTree(this.deps.trees, { treeId, viewerId })
    if (!access.ok) return access

    const { tree } = access.value.listing
    if (!confirmsTreeDeletion(tree, confirmation)) return err({ kind: 'TREE_NAME_MISMATCH' })

    // reason: read before deleting — once the members are gone, nothing points at their files.
    const photoUrls = photoUrlsOf(await this.deps.families.loadFamily(tree.id))
    await this.deps.unitOfWork.runInTransaction(({ trees }) => trees.delete(tree.id))
    await Promise.all(photoUrls.map((url) => discardPhotoFile(this.deps.storage, url)))
    return ok({})
  }
}
