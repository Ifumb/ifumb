import { PrismaPg } from '@prisma/adapter-pg'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { MemberId } from '@/core/shared/value-objects/member-id'
import { TreeId } from '@/core/shared/value-objects/tree-id'
import { ChangeMemberPhotoUseCase } from '@/core/use-cases/change-member-photo'
import { CreateMemberUseCase } from '@/core/use-cases/create-member'
import { DeleteMemberUseCase } from '@/core/use-cases/delete-member'
import { SetMemberVisibilityMaskUseCase } from '@/core/use-cases/set-member-visibility-mask'
import { ToggleMemberDiscoverableUseCase } from '@/core/use-cases/toggle-member-discoverable'
import { UpdateMemberUseCase } from '@/core/use-cases/update-member'
import { PrismaClient } from '@/infrastructure/persistence/prisma/generated/client'
import { PrismaFamilyReader } from '@/infrastructure/persistence/prisma/prisma-family-reader'
import { PrismaPendingChangeReader } from '@/infrastructure/persistence/prisma/prisma-pending-change-reader'
import { PrismaTreeReader } from '@/infrastructure/persistence/prisma/prisma-tree-reader'
import { PrismaUnitOfWork } from '@/infrastructure/persistence/prisma/prisma-unit-of-work'
import { PrismaUserRepository } from '@/infrastructure/persistence/prisma/prisma-user-repository'
import { SystemClock } from '@/infrastructure/system/system-clock'
import { UuidIdGenerator } from '@/infrastructure/system/uuid-id-generator'
import { InMemoryPhotoStorage } from '@/infrastructure/storage/in-memory-photo-storage'
import { dateOf } from '@tests/support/family-fixtures'
import { RecordingLogger, RecordingPendingChangeAlertMailer } from '@tests/support/fakes'
import { memberInput } from '@tests/support/member-inputs'
import { JPEG_BYTES } from '@tests/support/photo-bytes'
import { FakePhotoProcessor } from '@tests/support/photo-doubles'
import { TEST_DATABASE_URL } from '@tests/support/test-database'

const prisma = new PrismaClient({ adapter: new PrismaPg(TEST_DATABASE_URL) })
const families = new PrismaFamilyReader(prisma)
const deps = {
  trees: new PrismaTreeReader(prisma),
  families,
  unitOfWork: new PrismaUnitOfWork(prisma, { writesEnabled: true }),
  users: new PrismaUserRepository(prisma),
  pendingChanges: new PrismaPendingChangeReader(prisma),
  mailer: new RecordingPendingChangeAlertMailer(),
  logger: new RecordingLogger(),
  ids: new UuidIdGenerator(),
  clock: new SystemClock(),
  storage: null,
}
const TREE = 'tree_members'
const byOwner = { treeId: TREE, viewerId: 'usr_owner' }

async function createUser(id: string): Promise<void> {
  await prisma.user.create({
    data: { id, email: `${id}@ifumb.test`, passwordHash: 'x', firstName: id, lastName: 'Test' },
  })
}

async function addMember(firstName: string): Promise<string> {
  const created = await new CreateMemberUseCase(deps).execute({
    ...byOwner,
    ...memberInput({ firstName }),
  })
  if (!created.ok || created.value.outcome !== 'applied') {
    throw new Error(`Could not create ${firstName}`)
  }
  return created.value.memberId
}

beforeEach(async () => {
  await prisma.$executeRawUnsafe('TRUNCATE TABLE "User" CASCADE')
  await createUser('usr_owner')
  await prisma.tree.create({ data: { id: TREE, name: 'Famille Diallo', ownerId: 'usr_owner' } })
})

afterAll(async () => {
  await prisma.$disconnect()
})

describe('member writes through Prisma', () => {
  it('stores a new member with its dates as text and its history entry', async () => {
    const created = await new CreateMemberUseCase(deps).execute({
      ...byOwner,
      ...memberInput({ birthDate: dateOf('1932-05-07'), deathDate: dateOf('2001') }),
    })

    const memberId = created.ok && created.value.outcome === 'applied' ? created.value.memberId : ''
    const row = await prisma.member.findUniqueOrThrow({ where: { id: memberId } })
    const entries = await prisma.auditLog.findMany({ where: { targetId: memberId } })
    expect([row.firstName, row.birthDate, row.deathDate, row.treeId]).toEqual([
      'Awa',
      '1932-05-07',
      '2001',
      TREE,
    ])
    expect(entries.map((entry) => entry.action)).toEqual(['MEMBER_CREATED'])
  })

  it('clears the fields emptied by an update', async () => {
    const memberId = await addMember('Awa')

    const result = await new UpdateMemberUseCase(deps).execute({
      ...byOwner,
      memberId,
      ...memberInput({ tribe: null, birthDate: null, nickname: 'Mama' }),
    })

    const row = await prisma.member.findUniqueOrThrow({ where: { id: memberId } })
    expect(result).toEqual({ ok: true, value: { outcome: 'applied', changed: true } })
    expect([row.tribe, row.birthDate, row.nickname]).toEqual([null, null, 'Mama'])
  })

  it('lets the account that claimed a member edit it', async () => {
    const memberId = await addMember('Awa')
    await createUser('usr_claimer')
    await prisma.member.update({
      where: { id: memberId },
      data: { claimedByUserId: 'usr_claimer' },
    })
    await prisma.invitation.create({
      data: {
        treeId: TREE,
        email: 'usr_claimer@ifumb.test',
        userId: 'usr_claimer',
        status: 'ACCEPTED',
      },
    })

    const result = await new UpdateMemberUseCase(deps).execute({
      treeId: TREE,
      viewerId: 'usr_claimer',
      memberId,
      ...memberInput({ biography: 'Née au Fouta' }),
    })

    const family = await families.loadFamily(TreeId.fromString(TREE))
    const member = family.findMember(MemberId.fromString(memberId))
    expect(result).toEqual({ ok: true, value: { outcome: 'applied', changed: true } })
    expect([member?.claimedById, member?.details.biography]).toEqual([
      'usr_claimer',
      'Née au Fouta',
    ])
  })
})

describe('member discoverability through Prisma', () => {
  it('records whether a member is discoverable, with its history entry', async () => {
    const memberId = await addMember('Awa')

    const result = await new ToggleMemberDiscoverableUseCase(deps).execute({
      ...byOwner,
      memberId,
      discoverable: true,
    })

    const row = await prisma.member.findUniqueOrThrow({ where: { id: memberId } })
    const entry = await prisma.auditLog.findFirstOrThrow({
      where: { targetId: memberId, action: 'MEMBER_UPDATED' },
    })
    expect(result).toEqual({ ok: true, value: { changed: true } })
    expect(row.discoverable).toBe(true)
    expect(entry.diff).toEqual({
      before: { discoverable: false },
      after: { discoverable: true },
    })
  })
})

describe('member visibility mask through Prisma', () => {
  it('records the visibility mask of a living member, with its history entry', async () => {
    const memberId = await addMember('Awa')

    const result = await new SetMemberVisibilityMaskUseCase(deps).execute({
      ...byOwner,
      memberId,
      mask: 'MASKED',
    })

    const row = await prisma.member.findUniqueOrThrow({ where: { id: memberId } })
    const entry = await prisma.auditLog.findFirstOrThrow({
      where: { targetId: memberId, action: 'MEMBER_UPDATED' },
    })
    expect(result).toEqual({ ok: true, value: { changed: true } })
    expect(row.visibilityMask).toBe('MASKED')
    expect(entry.diff).toEqual({
      before: { visibilityMask: 'STANDARD' },
      after: { visibilityMask: 'MASKED' },
    })
  })

  it('refuses to mask a deceased member', async () => {
    const memberId = await addMember('Awa')
    await new UpdateMemberUseCase(deps).execute({
      ...byOwner,
      memberId,
      ...memberInput({ deathDate: dateOf('2020') }),
    })

    const result = await new SetMemberVisibilityMaskUseCase(deps).execute({
      ...byOwner,
      memberId,
      mask: 'MASKED',
    })

    expect(result).toEqual({ ok: false, error: { kind: 'MEMBER_IS_DECEASED' } })
  })
})

describe('member photos through Prisma', () => {
  it('points the member at its new photo and records the change', async () => {
    const memberId = await addMember('Awa')
    const storage = new InMemoryPhotoStorage()
    const photos = new FakePhotoProcessor()

    const result = await new ChangeMemberPhotoUseCase({ ...deps, storage, photos }).execute({
      ...byOwner,
      memberId,
      photo: JPEG_BYTES,
    })

    const row = await prisma.member.findUniqueOrThrow({ where: { id: memberId } })
    const entry = await prisma.auditLog.findFirstOrThrow({
      where: { targetId: memberId, action: 'MEMBER_UPDATED' },
    })
    expect(result.ok && row.photoUrl).toBe(result.ok ? result.value.photoUrl : 'refused')
    expect(entry.diff).toEqual({ before: { photoUrl: null }, after: { photoUrl: row.photoUrl } })
  })
})

describe('member deletion through Prisma', () => {
  const remove = (memberId: string) =>
    new DeleteMemberUseCase(deps).execute({ ...byOwner, memberId })

  it('deletes a member listed as a child, with its child links only', async () => {
    const [father, child, sibling] = [
      await addMember('Moussa'),
      await addMember('Awa'),
      await addMember('Fatou'),
    ]
    await prisma.union.create({
      data: {
        treeId: TREE,
        type: 'MARRIAGE',
        parent1Id: father,
        children: { create: [{ childId: child }, { childId: sibling }] },
      },
    })

    expect(await remove(child)).toEqual({ ok: true, value: { outcome: 'applied' } })
    expect(await prisma.member.count({ where: { id: child } })).toBe(0)
    expect(await prisma.unionChild.findMany({ select: { childId: true } })).toEqual([
      { childId: sibling },
    ])
    expect(
      await prisma.auditLog.count({ where: { targetId: child, action: 'MEMBER_DELETED' } }),
    ).toBe(1)
  })

  it('keeps the union of a deleted parent with the other parent', async () => {
    const [father, mother] = [await addMember('Moussa'), await addMember('Awa')]
    const union = await prisma.union.create({
      data: { treeId: TREE, type: 'MARRIAGE', parent1Id: father, parent2Id: mother },
    })

    await remove(father)

    const kept = await prisma.union.findUniqueOrThrow({ where: { id: union.id } })
    expect([kept.parent1Id, kept.parent2Id]).toEqual([null, mother])
  })
})
