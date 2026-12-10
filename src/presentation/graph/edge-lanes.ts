import { EDGE_BAR } from '@/presentation/graph/graph-dimensions'
import type { GraphEdge } from '@/presentation/graph/family-graph-types'

/** A node as drawn: where it is, how big, and whether it is a union. */
export type LaneNode = Readonly<{
  id: string
  x: number
  y: number
  width: number
  height: number
  union: boolean
}>

/** A union's bar: above it towards its parents, or below it towards its children. */
type Bar = {
  readonly key: string
  readonly side: 'above' | 'below'
  /** The union's top for a bar above it, its bottom for a bar below it. */
  readonly anchor: number
  /** The height of the union's middle, where the first bar of its parents runs through it. */
  readonly middle: number
  /** The union's own span, which another bar running through its row must not cross. */
  readonly unionLeft: number
  readonly unionRight: number
  /** How far the bar may move from the union before it would touch a member card. */
  readonly limit: number
  readonly left: number
  readonly right: number
  readonly edgeIds: string[]
}

/** Below this, in pixels, the members sit straight above or below the union. */
const MIN_BAR_LENGTH = 1

const centreX = (node: LaneNode) => node.x + node.width / 2
const bottom = (node: LaneNode) => node.y + node.height

/**
 * The height of the horizontal segment of each edge. The edges of one union meet on one bar: for
 * its parents, through its middle, so the union sits on the line between them; for its children,
 * below it. Two unions never share a line: bars of the same row whose spans overlap are put in
 * separate lanes, from left to right, which keeps the result the same from one render to the next;
 * a parents' bar that needs a lane of its own, or that would cross another union of its row, runs
 * above its union. A parent's edge runs from its point of departure,
 * given by `edgeExits`. Edges between hidden nodes are left out.
 */
export function edgeLanes(
  nodes: readonly LaneNode[],
  edges: readonly GraphEdge[],
  exits: ReadonlyMap<string, number> = new Map(),
): ReadonlyMap<string, number> {
  const byId = new Map(nodes.map((node) => [node.id, node] as const))
  const bars = new Map<string, Bar>()
  for (const edge of edges) {
    const source = byId.get(edge.source)
    const target = byId.get(edge.target)
    if (!source || !target) continue
    if (target.union) {
      addToBar(bars, edge.id, target, source, 'above', exits.get(edge.id) ?? 0)
    } else if (source.union) addToBar(bars, edge.id, source, target, 'below', 0)
  }

  const heights = new Map<string, number>()
  for (const row of rowsOf([...bars.values()])) {
    assignLanes(row).forEach((lane, bar) => {
      for (const edgeId of bar.edgeIds) heights.set(edgeId, barHeight(bar, lane))
    })
  }
  return heights
}

function addToBar(
  bars: Map<string, Bar>,
  edgeId: string,
  union: LaneNode,
  member: LaneNode,
  side: Bar['side'],
  exit: number,
) {
  const key = `${side}:${union.id}`
  const x = centreX(member) + exit
  const memberEdge = side === 'above' ? bottom(member) : member.y
  const bar = bars.get(key) ?? {
    key,
    side,
    anchor: side === 'above' ? union.y : bottom(union),
    middle: union.y + union.height / 2,
    unionLeft: union.x,
    unionRight: union.x + union.width,
    limit: memberEdge,
    left: centreX(union),
    right: centreX(union),
    edgeIds: [],
  }
  bars.set(key, {
    ...bar,
    limit: side === 'above' ? Math.max(bar.limit, memberEdge) : Math.min(bar.limit, memberEdge),
    left: Math.min(bar.left, x),
    right: Math.max(bar.right, x),
    edgeIds: [...bar.edgeIds, edgeId],
  })
}

/** Bars that could meet: on the same side of unions sitting at the same height. */
function rowsOf(bars: readonly Bar[]): Bar[][] {
  const rows = new Map<string, Bar[]>()
  for (const bar of bars) {
    const key = `${bar.side}:${Math.round(bar.anchor)}`
    rows.set(key, [...(rows.get(key) ?? []), bar])
  }
  return [...rows.values()]
}

/**
 * Greedy interval colouring: a bar takes the first lane whose last bar ends before it starts. For
 * parents, lane 0 runs through the unions, so a bar spanning another union starts at lane 1.
 */
function assignLanes(row: readonly Bar[]): Map<Bar, number> {
  const sorted = [...row].sort(
    (a, b) => a.left - b.left || a.right - b.right || a.key.localeCompare(b.key),
  )
  const laneEnds: number[] = []
  const lanes = new Map<Bar, number>()
  for (const bar of sorted) {
    // A bar with no length draws no horizontal line, so it needs no lane of its own.
    if (bar.right - bar.left < MIN_BAR_LENGTH) {
      lanes.set(bar, 0)
      continue
    }
    const first = bar.side === 'above' && spansAnotherUnion(bar, row) ? 1 : 0
    const free = laneEnds.findIndex((end, lane) => lane >= first && end < bar.left)
    const lane = free === -1 ? Math.max(first, laneEnds.length) : free
    while (laneEnds.length < lane) laneEnds.push(-Infinity)
    laneEnds[lane] = bar.right
    lanes.set(bar, lane)
  }
  return lanes
}

const spansAnotherUnion = (bar: Bar, row: readonly Bar[]) =>
  row.some((other) => other !== bar && other.unionLeft < bar.right && other.unionRight > bar.left)

/**
 * The parents' first bar runs through the union's middle; any other bar runs out from the union by
 * one clearance plus one step per further lane, never closer to a card than that.
 */
function barHeight(bar: Bar, lane: number): number {
  if (bar.side === 'above') {
    if (lane === 0) return bar.middle
    const distance = EDGE_BAR.clearance + (lane - 1) * EDGE_BAR.laneStep
    return Math.max(bar.anchor - distance, Math.min(bar.anchor, bar.limit + EDGE_BAR.clearance))
  }
  const distance = EDGE_BAR.clearance + lane * EDGE_BAR.laneStep
  return Math.min(bar.anchor + distance, Math.max(bar.anchor, bar.limit - EDGE_BAR.clearance))
}
