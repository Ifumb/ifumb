import { edgeExits } from '@/presentation/graph/edge-exits'
import { edgeLanes } from '@/presentation/graph/edge-lanes'
import type { GraphEdge, PositionedNode } from '@/presentation/graph/family-graph-types'
import { nodeSize } from '@/presentation/graph/graph-dimensions'

export type Box = Readonly<{ id: string; left: number; top: number; right: number; bottom: number }>
type Segment = Readonly<{ edgeId: string; x1: number; y1: number; x2: number; y2: number }>

export function boxOf(node: PositionedNode): Box {
  const { width, height } = nodeSize(node)
  const { x, y } = node.position
  return { id: node.id, left: x, top: y, right: x + width, bottom: y + height }
}

export const centreX = (box: Box) => (box.left + box.right) / 2

/** True when the two boxes share some area, not just an edge. */
export function overlaps(a: Box, b: Box): boolean {
  return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
}

/**
 * The straight pieces each edge is drawn with, as `FamilyEdge` draws them: down from its point of
 * departure, across on its bar, then down to its end, or, for a bar through the union, across to
 * the union's side.
 */
export function edgeSegments(
  nodes: readonly PositionedNode[],
  edges: readonly GraphEdge[],
): Segment[] {
  const boxes = new Map(nodes.map((node) => [node.id, boxOf(node)] as const))
  const drawn = nodes.map((node) => ({
    id: node.id,
    ...node.position,
    ...nodeSize(node),
    union: node.data.kind === 'union',
  }))
  const exits = edgeExits(drawn, edges)
  const lanes = edgeLanes(drawn, edges, exits)
  return edges.flatMap((edge) => {
    const source = boxes.get(edge.source)
    const target = boxes.get(edge.target)
    const bar = lanes.get(edge.id)
    if (!source || !target || bar === undefined) return []
    const x1 = centreX(source) + (exits.get(edge.id) ?? 0)
    const [y1, x2, y2] = [source.bottom, centreX(target), target.top]
    if (bar > y2 && x1 !== x2) {
      const side = x1 < x2 ? target.left : target.right
      return [
        { edgeId: edge.id, x1, y1, x2: x1, y2: bar },
        { edgeId: edge.id, x1, y1: bar, x2: side, y2: bar },
      ]
    }
    return [
      { edgeId: edge.id, x1, y1, x2: x1, y2: bar },
      { edgeId: edge.id, x1, y1: bar, x2, y2: bar },
      { edgeId: edge.id, x1: x2, y1: bar, x2, y2 },
    ]
  })
}

/** True when an axis-aligned segment runs through the inside of the box. */
export function crosses(segment: Segment, box: Box): boolean {
  const left = Math.min(segment.x1, segment.x2)
  const right = Math.max(segment.x1, segment.x2)
  const top = Math.min(segment.y1, segment.y2)
  const bottom = Math.max(segment.y1, segment.y2)
  return left < box.right && right > box.left && top < box.bottom && bottom > box.top
}
