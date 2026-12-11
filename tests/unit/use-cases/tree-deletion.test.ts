import { beforeEach, describe, expect, it } from 'vitest'
import { CrossTreeLink } from '@/core/entities/cross-tree-link'
import { Invitation, type InvitationStatus } from '@/core/entities/invitation'
import { TreeId } from '@/core/shared/value-objects/tree-id'
import { DeleteTreeUseCase } from '@/core/use-cases/delete-tree'
import { GetTreeDeletionImpactUseCase } from '@/core/use-cases/get-tree-deletion-impact'
import { InMemoryCrossTreeLinkReader } from '@/infrastructure/persistence/in-memory/in-memory-cross-tree-link-reader'
import { InMemoryInvitationReader } from '@/infrastructure/persistence/in-memory/in-memory-invitation-reader'
import {
  AWA_PHOTO_URL,
  MEMBER_WRITES_NOW,
  memberWriteWorld,
} from '@tests/support/member-write-world'
import { aUnion } from '@tests/support/family-fixtures'
import { EDITOR_ID, OWNER_ID, STRANGER_ID } from '@tests/support/tree-fixtures'

const TREE_NAME = 'Famille Diallo'

describe('DeleteTreeUseCase', () => {
  let world: ReturnType<typeof memberWriteWorld>

  beforeEach(() => {
    world = memberWriteWorld()
  })

  const deleteTree = (viewerId: string, confirmation = TREE_NAME, treeId = 'tree_diallo') =>
    new DeleteTreeUseCase(world.deps()).execute({ treeId, viewerId, confirmation })

  it('deletes the tree its owner named, then its members’ photo files', async () => {
    expect(await deleteTree(OWNER_ID)).toEqual({ ok: true, value: {} })
    expect(world.unitOfWork.deletedTreeIds).toEqual(['tree_diallo'])
    expect(world.storage.removed).toEqual([AWA_PHOTO_URL])
  })

  it('accepts the name typed with spaces around it', async () => {
    expect((await deleteTree(OWNER_ID, `  ${TREE_NAME} `)).ok).toBe(true)
  })

  it.each([['Famille diallo'], ['Famille'], ['']])(
    'refuses the confirmation %j and deletes nothing',
    async (typed) => {
      expect(await deleteTree(OWNER_ID, typed)).toEqual({
        ok: false,
        error: { kind: 'TREE_NAME_MISMATCH' },
      })
      expect([world.unitOfWork.transactions, world.storage.removed]).toEqual([0, []])
    },
  )

  it.each([
    [EDITOR_ID, 'tree_diallo', 'TREE_MANAGEMENT_FORBIDDEN'],
    [STRANGER_ID, 'tree_diallo', 'ACCESS_DENIED'],
    [OWNER_ID, 'tree_unknown', 'TREE_NOT_FOUND'],
  ])('refuses %s on %s with %s', async (viewerId, treeId, kind) => {
    expect(await deleteTree(viewerId, TREE_NAME, treeId)).toEqual({ ok: false, error: { kind } })
    expect(world.unitOfWork.deletedTreeIds).toEqual([])
  })

  it('keeps the deletion when a photo file cannot be removed', async () => {
    world.storage.failRemovals()

    expect((await deleteTree(OWNER_ID)).ok).toBe(true)
    expect(world.unitOfWork.deletedTreeIds).toEqual(['tree_diallo'])
  })
})

describe('GetTreeDeletionImpactUseCase', () => {
  let world: ReturnType<typeof memberWriteWorld>
  let invitations: InMemoryInvitationReader
  let crossTreeLinks: InMemoryCrossTreeLinkReader

  beforeEach(() => {
    world = memberWriteWorld()
    invitations = new InMemoryInvitationReader()
    crossTreeLinks = new InMemoryCrossTreeLinkReader()
  })

  const impact = (viewerId: string) =>
    new GetTreeDeletionImpactUseCase({ ...world.deps(), invitations, crossTreeLinks }).execute({
      treeId: 'tree_diallo',
      viewerId,
    })

  const invitation = (id: string, status: InvitationStatus) =>
    Invitation.create({
      ...{ id, treeId: 'tree_diallo', email: `${id}@example.com`, role: 'EDITOR', status },
      ...{ token: null, expiresAt: null, userId: null },
      ...{ createdAt: MEMBER_WRITES_NOW, updatedAt: MEMBER_WRITES_NOW },
    })

  it('counts everything the tree would lose', async () => {
    world.families.seed('tree_diallo', {
      members: (await world.families.loadFamily(TreeId.fromString('tree_diallo'))).members(),
      unions: [aUnion()],
    })
    invitations.seed(invitation('inv_accepted', 'ACCEPTED'))
    invitations.seed(invitation('inv_pending', 'PENDING'))
    const link = CrossTreeLink.create({
      ...{ id: 'lnk_1', tree1Id: 'tree_diallo', member1Id: 'mbr_awa' },
      ...{ tree2Id: 'tree_toure', member2Id: 'mbr_toure', createdAt: MEMBER_WRITES_NOW },
    })
    crossTreeLinks.seedView('tree_diallo', {
      link,
      linkedTreeName: 'Famille Touré',
      linkedMemberName: null,
      ownMemberName: null,
    })

    expect(await impact(OWNER_ID)).toEqual({
      ok: true,
      value: {
        ...{ id: 'tree_diallo', name: TREE_NAME, members: 2, unions: 1, photos: 1 },
        ...{ collaborators: 1, crossTreeLinks: 1 },
      },
    })
  })

  it('shows it to the owner only', async () => {
    expect(await impact(EDITOR_ID)).toEqual({
      ok: false,
      error: { kind: 'TREE_MANAGEMENT_FORBIDDEN' },
    })
  })
})
