import { describe, expect, it } from 'vitest'
import type { PositionedNode } from '@/presentation/graph/family-graph-types'
import { MEMBER_NODE_SIZE, UNION_NODE_SIZE } from '@/presentation/graph/graph-dimensions'
import { openingFrameNodeIds } from '@/presentation/graph/opening-frame'

const PHONE = { width: 360, height: 611 }
const DESKTOP = { width: 1366, height: 600 }
const COLUMN = MEMBER_NODE_SIZE.width + 40
const ROW = MEMBER_NODE_SIZE.height + 120

function member(id: string, column: number, row: number): PositionedNode {
  return {
    id,
    position: { x: column * COLUMN, y: row * ROW },
    data: {
      kind: 'member',
      name: id,
      firstName: id,
      lastName: null,
      pivotMemberId: null,
      href: `/tree/t/member/${id}`,
      initial: 'X',
      lifespan: null,
      tribesLabel: null,
      photoSrc: null,
      approximate: false,
      pending: null,
      relativeGenerationLabel: null,
      tribes: [],
      ethnicities: [],
      gender: null,
      generation: row,
      foreign: null,
      bridgeLinks: [],
    },
  }
}

/** A union drawn between the row of its parents and the row of its children. */
function union(id: string, column: number, row: number): PositionedNode {
  return {
    id,
    position: {
      x: column * COLUMN + (MEMBER_NODE_SIZE.width - UNION_NODE_SIZE.width) / 2,
      y: row * ROW + MEMBER_NODE_SIZE.height + 36,
    },
    data: {
      kind: 'union',
      typeLabel: 'Mariage',
      href: `/tree/t/union/${id}`,
      label: 'Mariage',
      icon: 'rings',
      pending: null,
      foreign: null,
    },
  }
}

/** Two founders, their three children, and four grandchildren: wider than a phone at 60 %. */
const WIDE_FAMILY = [
  member('awa', 1, 0),
  member('moussa', 2, 0),
  union('u1', 1.5, 0),
  member('fatou', 0, 1),
  member('ibrahima', 1.5, 1),
  member('mariama', 3, 1),
  union('u2', 0.5, 1),
  member('aminata', 0, 2),
  member('sekou', 1, 2),
  member('alpha', 2, 2),
  member('oumar', 3, 2),
]

describe('openingFrameNodeIds', () => {
  it('frames the whole family when it fits the screen at a readable zoom', () => {
    expect(openingFrameNodeIds(WIDE_FAMILY, DESKTOP)).toBeNull()
  })

  it('frames the oldest generation of a family too wide for a phone', () => {
    expect(openingFrameNodeIds(WIDE_FAMILY, PHONE)).toEqual(['awa', 'moussa'])
  })

  it('frames as many generations from the top as a tall screen holds', () => {
    const lineage = [0, 1, 2, 3, 4, 5].map((row) => member(`g${row}`, 0, row))
    expect(openingFrameNodeIds(lineage, PHONE)).toEqual(['g0', 'g1', 'g2'])
  })

  it('keeps the unions drawn between the framed generations', () => {
    const couple = [member('awa', 0, 0), member('moussa', 1, 0), union('u1', 0.5, 0)]
    const family = [
      ...couple,
      member('fatou', 0, 1),
      ...[0, 1, 2, 3].map((c) => member(`k${c}`, c, 2)),
    ]
    expect(openingFrameNodeIds(family, PHONE)).toEqual(['awa', 'moussa', 'u1', 'fatou'])
  })

  it('leaves an empty graph to the default framing', () => {
    expect(openingFrameNodeIds([], PHONE)).toBeNull()
  })
})
