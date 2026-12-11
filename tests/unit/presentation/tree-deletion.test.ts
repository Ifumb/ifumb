import { describe, expect, it } from 'vitest'
import { deletionReady, treeDeletionSchema } from '@/presentation/forms/tree-deletion-form'
import {
  DASHBOARD_AFTER_DELETION,
  deletionLosses,
  treeDeletedNotice,
  TREE_DELETED_VALUE,
} from '@/presentation/mappers/tree-deletion-view-models'
import { TREE_DELETION_MESSAGES } from '@/presentation/messages/tree-deletion-messages'

const EMPTY = { id: 'tree_x', name: 'Famille X', members: 0, unions: 0, photos: 0 }
const NOTHING_SHARED = { collaborators: 0, crossTreeLinks: 0 }

describe('deletionLosses', () => {
  it('names only what the tree has, then what every tree loses', () => {
    expect(deletionLosses({ ...EMPTY, ...NOTHING_SHARED, members: 1 })).toEqual([
      '1 membre, avec sa fiche.',
      ...TREE_DELETION_MESSAGES.alwaysLost,
    ])
  })

  it('agrees each count in French', () => {
    const losses = deletionLosses({
      ...EMPTY,
      ...{ members: 12, unions: 4, photos: 3, collaborators: 2, crossTreeLinks: 2 },
    })
    expect(losses.slice(0, 5)).toEqual([
      '12 membres, avec leurs fiches.',
      '4 unions, avec leurs liens de parenté.',
      '3 photos, effacées de notre stockage.',
      '2 collaborateurs perdront l’accès à l’arbre.',
      '2 liens avec d’autres familles seront coupés ; leurs propriétaires ne seront pas prévenus.',
    ])
  })
})

describe('deletionReady', () => {
  it.each([
    [true, 'Famille X', true],
    [true, ' Famille X ', true],
    [false, 'Famille X', false],
    [true, 'famille x', false],
    [true, '', false],
  ])('ticked %s, typed %j: %s', (acknowledged, typed, ready) => {
    expect(deletionReady(acknowledged, typed, 'Famille X')).toBe(ready)
  })
})

describe('treeDeletionSchema', () => {
  it('requires the warning ticked and a name typed', () => {
    const parsed = treeDeletionSchema.safeParse({ acknowledged: '', confirmation: ' ' })
    expect(parsed.success).toBe(false)
  })

  it('accepts a ticked warning and a typed name', () => {
    const parsed = treeDeletionSchema.safeParse({ acknowledged: 'on', confirmation: 'Famille X' })
    expect(parsed.success && parsed.data.confirmation).toBe('Famille X')
  })
})

describe('the notice after a deletion', () => {
  it('is announced by the dashboard address the owner is sent to', () => {
    expect(DASHBOARD_AFTER_DELETION).toContain(TREE_DELETED_VALUE)
    expect(treeDeletedNotice(TREE_DELETED_VALUE)).toBe(TREE_DELETION_MESSAGES.deleted)
    expect(treeDeletedNotice('other')).toBeUndefined()
  })
})
