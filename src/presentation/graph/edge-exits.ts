import { EDGE_EXIT } from '@/presentation/graph/graph-dimensions'
import type { LaneNode } from '@/presentation/graph/edge-lanes'
import type { GraphEdge } from '@/presentation/graph/family-graph-types'

const centreX = (node: LaneNode) => node.x + node.width / 2

/**
 * How far from the middle of its card each edge leaves, for members with more than one union:
 * one point per union along the bottom of the card, in the order of the unions from left to
 * right, so each edge goes down its own line. The points stay within the card, a margin from
 * each side. Edges of a member with one union, and edges between hidden nodes, are left out.
 */
export function edgeExits(
  nodes: readonly LaneNode[],
  edges: readonly GraphEdge[],
): ReadonlyMap<string, number> {
  const byId = new Map(nodes.map((node) => [node.id, node] as const))
  const byMember = new Map<LaneNode, { edgeId: string; union: LaneNode }[]>()
  for (const edge of edges) {
    const member = byId.get(edge.source)
    const union = byId.get(edge.target)
    if (!member || !union || member.union || !union.union) continue
    byMember.set(member, [...(byMember.get(member) ?? []), { edgeId: edge.id, union }])
  }

  const exits = new Map<string, number>()
  byMember.forEach((links, member) => {
    if (links.length < 2) return
    const step = Math.min(
      EDGE_EXIT.step,
      Math.max(0, member.width - 2 * EDGE_EXIT.margin) / (links.length - 1),
    )
    const middle = (links.length - 1) / 2
    ;[...links]
      .sort((a, b) => centreX(a.union) - centreX(b.union) || a.edgeId.localeCompare(b.edgeId))
      .forEach(({ edgeId }, index) => exits.set(edgeId, (index - middle) * step))
  })
  return exits
}
