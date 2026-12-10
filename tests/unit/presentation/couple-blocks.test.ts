import { describe, expect, it } from 'vitest'
import { coupleBlocks } from '@/presentation/graph/couple-blocks'
import type { UnlaidGraph } from '@/presentation/graph/family-graph-view-models'
import {
  familyOf,
  FOUR_PARTNERS,
  REMARRIAGE_CHAIN,
  THREE_UNIONS,
} from '@tests/support/graph-fixtures'

const shapeOf = (tree: UnlaidGraph) => ({
  memberIds: tree.nodes.filter((node) => node.data.kind === 'member').map((node) => node.id),
  unionIds: tree.nodes.filter((node) => node.data.kind === 'union').map((node) => node.id),
  edges: tree.edges,
})

const names = (tree: UnlaidGraph) =>
  coupleBlocks(shapeOf(tree)).map((block) =>
    block.members.map((id) => id.replace('member_', '')).join(' '),
  )

describe('coupleBlocks', () => {
  it('follows a chain of remarriages from one end to the other', () => {
    expect(names(REMARRIAGE_CHAIN)).toContain('Ana Ben Cleo Dan')
  })

  it('puts a person with many partners in the middle, partners shared out on both sides', () => {
    expect(names(FOUR_PARTNERS)).toContain('P4 P2 Hub P1 P3')
  })

  it('keeps a person with two partners between them, and a single parent alone', () => {
    const blocks = names(THREE_UNIONS)
    expect(blocks).toContain('Robert Rosine Yann')
    expect(blocks).toContain('Jonas')
  })

  it('gives each union to the block of its parents', () => {
    const blocks = coupleBlocks(shapeOf(THREE_UNIONS))
    const rosine = blocks.find((block) => block.members.includes('member_Rosine'))
    expect(rosine?.unions).toEqual(['union_u3', 'union_u4', 'union_u5'])
  })

  it('walks a loop of partners in a stable order', () => {
    const loop = familyOf([
      { parents: ['A', 'B'] },
      { parents: ['B', 'C'] },
      { parents: ['C', 'A'] },
    ])
    expect(names(loop)).toEqual(['A B C'])
    expect(names(loop)).toEqual(names(loop))
  })

  it('makes a union without a parent a block of its own', () => {
    const orphan: UnlaidGraph = {
      nodes: familyOf([{ parents: ['A'], children: ['B'] }]).nodes,
      edges: [{ id: 'edge_child_u0_B', source: 'union_u0', target: 'member_B' }],
    }
    const blocks = coupleBlocks(shapeOf(orphan))
    expect(blocks.find((block) => block.unions.includes('union_u0'))?.members).toEqual([])
  })
})
