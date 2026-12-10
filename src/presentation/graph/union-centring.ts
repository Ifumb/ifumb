import { edgeExits } from '@/presentation/graph/edge-exits'
import type { GraphEdge } from '@/presentation/graph/family-graph-types'
import { UNION_GAP, UNION_NODE_SIZE } from '@/presentation/graph/graph-dimensions'

type Size = Readonly<{ width: number; height: number }>
type Point = { x: number; y: number }

export type UnionCentringInput = Readonly<{
  unionIds: readonly string[]
  edges: readonly GraphEdge[]
  size: (id: string) => Size
}>

const HALF = UNION_NODE_SIZE.width / 2

/**
 * Moves each union of two parents or more along its parents' line until it sits over its
 * children, so the edge down to them runs straight. A union stays between the points its parents'
 * edges leave from, a clearance in from each, so every edge still meets it on its side, and never
 * comes nearer another union of its row than the union gap; where it cannot reach its children it
 * stops as close as it may. Unions are taken from left to right, so the result is stable.
 */
export function centreUnionsOnChildren(
  positions: Map<string, Point>,
  input: UnionCentringInput,
): void {
  const unions = new Set(input.unionIds)
  const centreOf = (id: string) => {
    const position = positions.get(id)
    return position && position.x + input.size(id).width / 2
  }
  const exits = edgeExits(
    [...positions].map(([id, position]) => ({
      id,
      ...position,
      ...input.size(id),
      union: unions.has(id),
    })),
    input.edges,
  )

  const departures = new Map<string, number[]>()
  const children = new Map<string, number[]>()
  for (const edge of input.edges) {
    if (unions.has(edge.target)) {
      const centre = centreOf(edge.source)
      if (centre === undefined) continue
      const x = centre + (exits.get(edge.id) ?? 0)
      departures.set(edge.target, [...(departures.get(edge.target) ?? []), x])
    } else if (unions.has(edge.source)) {
      const centre = centreOf(edge.target)
      if (centre !== undefined)
        children.set(edge.source, [...(children.get(edge.source) ?? []), centre])
    }
  }

  const ordered = input.unionIds
    .filter((id) => positions.has(id))
    .sort((a, b) => (centreOf(a) ?? 0) - (centreOf(b) ?? 0) || a.localeCompare(b))
  for (const unionId of ordered) {
    const from = departures.get(unionId) ?? []
    const below = children.get(unionId) ?? []
    const position = positions.get(unionId)
    if (from.length < 2 || below.length === 0 || !position) continue
    const target = (Math.min(...below) + Math.max(...below)) / 2
    const [low, high] = roomOnRow(unionId, position, positions, ordered, {
      low: Math.min(...from) + HALF + UNION_GAP,
      high: Math.max(...from) - HALF - UNION_GAP,
    })
    if (low > high) continue
    positions.set(unionId, { ...position, x: Math.min(high, Math.max(low, target)) - HALF })
  }
}

/** The centres the union may take, narrowed so it keeps clear of the other unions of its row. */
function roomOnRow(
  unionId: string,
  position: Point,
  positions: ReadonlyMap<string, Point>,
  unionIds: readonly string[],
  room: Readonly<{ low: number; high: number }>,
): [number, number] {
  const centre = position.x + HALF
  const clearance = UNION_NODE_SIZE.width + UNION_GAP
  let { low, high } = room
  for (const otherId of unionIds) {
    const other = positions.get(otherId)
    if (otherId === unionId || !other || other.y !== position.y) continue
    const otherCentre = other.x + HALF
    if (otherCentre <= centre) low = Math.max(low, otherCentre + clearance)
    else high = Math.min(high, otherCentre - clearance)
  }
  return [low, high]
}
