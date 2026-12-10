import { describe, expect, it } from 'vitest'
import type { PositionedNode } from '@/presentation/graph/family-graph-types'
import type { UnlaidGraph } from '@/presentation/graph/family-graph-view-models'
import { layoutNodes } from '@/presentation/graph/layout-family-graph'
import {
  COUSINS,
  FOUR_GENERATIONS,
  FOUR_PARTNERS,
  REMARRIAGE_CHAIN,
  THREE_UNIONS,
} from '@tests/support/graph-fixtures'
import { boxOf, centreX, crosses, edgeSegments, overlaps } from '@tests/support/graph-geometry'

const TREES: Readonly<Record<string, UnlaidGraph>> = {
  'four generations': FOUR_GENERATIONS,
  'three unions': THREE_UNIONS,
  'remarriage chain': REMARRIAGE_CHAIN,
  'four partners': FOUR_PARTNERS,
  cousins: COUSINS,
}

const laidOut = (tree: UnlaidGraph) => layoutNodes(tree.nodes, tree.edges)

function parentsOf(tree: UnlaidGraph, unionId: string): string[] {
  return tree.edges.filter((edge) => edge.target === unionId).map((edge) => edge.source)
}

function partnersOf(tree: UnlaidGraph, memberId: string): Set<string> {
  const unions = tree.edges.filter((edge) => edge.source === memberId).map((edge) => edge.target)
  return new Set(unions.flatMap((unionId) => parentsOf(tree, unionId)))
}

const unionIdsOf = (tree: UnlaidGraph) =>
  tree.nodes.filter((node) => node.data.kind === 'union').map((node) => node.id)

const byId = (nodes: readonly PositionedNode[]) =>
  new Map(nodes.map((node) => [node.id, boxOf(node)] as const))

describe.each(Object.entries(TREES))('the layout of %s', (_, tree) => {
  const nodes = laidOut(tree)
  const boxes = byId(nodes)
  const cards = nodes.filter((node) => node.data.kind === 'member').map(boxOf)

  it('keeps every card between two partners a partner of one of them', () => {
    for (const unionId of unionIdsOf(tree)) {
      const [a, b] = parentsOf(tree, unionId).map((id) => boxes.get(id))
      if (!a || !b) continue
      const [left, right] = [Math.min(a.left, b.left), Math.max(a.right, b.right)]
      const between = cards.filter(
        (card) => card.top === a.top && card.left > left && card.right < right,
      )
      const allowed = new Set([...partnersOf(tree, a.id), ...partnersOf(tree, b.id)])
      expect(between.filter((card) => !allowed.has(card.id))).toEqual([])
      expect(a.top).toBe(b.top)
    }
  })

  it('puts a union of two parents under them, between their centres', () => {
    for (const unionId of unionIdsOf(tree)) {
      const union = boxes.get(unionId)
      const parents = parentsOf(tree, unionId).flatMap((id) => boxes.get(id) ?? [])
      if (!union || parents.length < 2) continue
      const xs = parents.map(centreX)
      expect(centreX(union)).toBeGreaterThan(Math.min(...xs))
      expect(centreX(union)).toBeLessThan(Math.max(...xs))
      expect(union.top).toBeGreaterThan(Math.max(...parents.map((parent) => parent.bottom)))
    }
  })

  it('lets no node overlap another', () => {
    const all = [...boxes.values()]
    const pairs = all.flatMap((a, index) => all.slice(index + 1).map((b) => [a, b] as const))
    expect(pairs.filter(([a, b]) => overlaps(a, b)).map(([a, b]) => `${a.id}/${b.id}`)).toEqual([])
  })

  it('draws no edge through a node that is neither its start nor its end', () => {
    const edges = new Map(tree.edges.map((edge) => [edge.id, edge] as const))
    const crossings = edgeSegments(nodes, tree.edges).flatMap((segment) => {
      const edge = edges.get(segment.edgeId)
      return [...boxes.values()]
        .filter((box) => box.id !== edge?.source && box.id !== edge?.target)
        .filter((box) => crosses(segment, box))
        .map((box) => `${segment.edgeId} × ${box.id}`)
    })
    expect(crossings).toEqual([])
  })

  it('gives every card of a row the same top', () => {
    const tops = [...new Set(cards.map((card) => card.top))].sort((a, b) => a - b)
    const gaps = tops.slice(1).map((top, index) => top - (tops[index] ?? 0))
    expect(
      gaps.every((gap) => gap >= Math.min(...cards.map((card) => card.bottom - card.top))),
    ).toBe(true)
  })

  it('lays the same tree out the same way every time', () => {
    expect(laidOut(tree)).toEqual(nodes)
  })
})
