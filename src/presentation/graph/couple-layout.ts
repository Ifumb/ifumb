import dagre from '@dagrejs/dagre'
import { coupleBlocks, parentsByUnion, type CoupleBlock } from '@/presentation/graph/couple-blocks'
import type { GraphEdge } from '@/presentation/graph/family-graph-types'
import {
  BLOCK_GAP,
  PARTNER_GAP,
  RANK_GAP,
  UNION_GAP,
  UNION_NODE_SIZE,
} from '@/presentation/graph/graph-dimensions'
import { packRow } from '@/presentation/graph/row-packing'
import { centreUnionsOnChildren } from '@/presentation/graph/union-centring'

type Size = Readonly<{ width: number; height: number }>
type Point = { x: number; y: number }

/** The graph as the layout needs it: which nodes are members, which unions, and their sizes. */
export type CoupleLayoutInput = Readonly<{
  memberIds: readonly string[]
  unionIds: readonly string[]
  edges: readonly GraphEdge[]
  size: (id: string) => Size
}>

// Top to bottom, generations as ranks; rows sit far enough apart for the lanes of edge-lanes.ts.
const DAGRE_OPTIONS = {
  rankdir: 'TB',
  nodesep: BLOCK_GAP,
  ranksep: RANK_GAP,
  marginx: 40,
  marginy: 40,
}

type MeasuredBlock = CoupleBlock & {
  readonly width: number
  readonly height: number
  readonly cardHeight: number
}

/**
 * The top-left corner of every node. Partners stand side by side (see `couple-blocks.ts`), dagre
 * puts the blocks in rows, then each row, from the top, is placed again under the unions its
 * members come from: dagre sees a block as one box and cannot tell which of its unions a child
 * belongs to. Every card of a row shares one top, and its unions one band under it. Last, each
 * union moves along its parents' line to sit over its children (see `union-centring.ts`).
 */
export function layoutCouples(input: CoupleLayoutInput): ReadonlyMap<string, Point> {
  const parents = parentsByUnion(input)
  const blocks = coupleBlocks(input).map((block) => measureBlock(block, input.size))
  const unions = new Set(input.unionIds)
  const placed = placeBlocks(blocks, input.edges, unions)
  const unionsOfChild = new Map<string, string[]>()
  for (const edge of input.edges) {
    if (unions.has(edge.source))
      unionsOfChild.set(edge.target, [...(unionsOfChild.get(edge.target) ?? []), edge.source])
  }

  const positions = new Map<string, Point>()
  const unionX = new Map<string, number>()
  for (const row of rowsOf(blocks, placed)) {
    const wanted = row.blocks.map((block) =>
      bestPlacement(
        block,
        placed.get(block.id)?.x ?? 0,
        (id) => (unionsOfChild.get(id) ?? []).flatMap((union) => unionX.get(union) ?? []),
        input.size,
      ),
    )
    wanted.sort((a, b) => a.left - b.left || a.block.id.localeCompare(b.block.id))
    const lefts = packRow(
      wanted.map(({ block, left }) => ({ width: block.width, wantedLeft: left })),
      BLOCK_GAP,
    )
    wanted.forEach(({ block, order }, index) => {
      const left = lefts[index] ?? 0
      const cards = unfoldCards(order, left, row.top, input.size, positions)
      const unionTop = row.top + row.cardHeight + RANK_GAP
      unionCentres(block, cards, parents, left + block.width / 2).forEach((centre, unionId) => {
        unionX.set(unionId, centre)
        positions.set(unionId, { x: centre - UNION_NODE_SIZE.width / 2, y: unionTop })
      })
    })
  }
  centreUnionsOnChildren(positions, input)
  return positions
}

function measureBlock(block: CoupleBlock, size: (id: string) => Size): MeasuredBlock {
  const cards = block.members.map(size)
  const cardHeight = Math.max(0, ...cards.map((card) => card.height))
  const cardsWidth =
    cards.reduce((total, card) => total + card.width, 0) +
    Math.max(0, cards.length - 1) * PARTNER_GAP
  return {
    ...block,
    cardHeight,
    width: Math.max(cardsWidth, UNION_NODE_SIZE.width),
    height: cardHeight + (block.unions.length > 0 ? RANK_GAP + UNION_NODE_SIZE.height : 0),
  }
}

/** dagre places each block's centre; a block leads to the blocks of the children of its unions. */
// reason: les mutations de dagre restent confinées à cette fonction de placement.
function placeBlocks(
  blocks: readonly MeasuredBlock[],
  edges: readonly GraphEdge[],
  unions: ReadonlySet<string>,
): ReadonlyMap<string, Point> {
  const blockOf = new Map(
    blocks.flatMap((block) =>
      [...block.members, ...block.unions].map((id) => [id, block.id] as const),
    ),
  )
  const graph = new dagre.graphlib.Graph()
  graph.setGraph(DAGRE_OPTIONS)
  graph.setDefaultEdgeLabel(() => ({}))
  blocks.forEach((block) => graph.setNode(block.id, { width: block.width, height: block.height }))
  for (const edge of edges) {
    const from = blockOf.get(edge.source)
    const to = blockOf.get(edge.target)
    if (!from || !to || from === to || !unions.has(edge.source)) continue
    const existing = graph.edge(from, to) as { weight?: number } | undefined
    graph.setEdge(from, to, { weight: (existing?.weight ?? 0) + 1 })
  }
  dagre.layout(graph)
  return new Map(blocks.map((block) => [block.id, graph.node(block.id)] as const))
}

type Row = { top: number; cardHeight: number; blocks: MeasuredBlock[] }

/** The rows dagre made, from the top: dagre centres blocks of unequal heights on their row. */
function rowsOf(blocks: readonly MeasuredBlock[], placed: ReadonlyMap<string, Point>): Row[] {
  const rows = new Map<number, Row>()
  for (const block of blocks) {
    const y = placed.get(block.id)?.y ?? 0
    const key = Math.round(y)
    const row = rows.get(key) ?? { top: Infinity, cardHeight: 0, blocks: [] }
    row.top = Math.min(row.top, y - block.height / 2)
    row.cardHeight = Math.max(row.cardHeight, block.cardHeight)
    row.blocks.push(block)
    rows.set(key, row)
  }
  return [...rows.values()].sort((a, b) => a.top - b.top)
}

type Placement = { block: MeasuredBlock; order: readonly string[]; left: number }

/**
 * Where a block would like to stand: each member whose parents are already placed pulls it so
 * that the member stands under their union. Read left to right or right to left, whichever lets
 * the members agree best; a block with no parents placed keeps dagre's position.
 */
function bestPlacement(
  block: MeasuredBlock,
  dagreCentre: number,
  parentUnionsX: (memberId: string) => readonly number[],
  size: (id: string) => Size,
): Placement {
  const candidates = [block.members, [...block.members].reverse()].map((order) => {
    const shifts: number[] = []
    let offset = 0
    for (const id of order) {
      const centre = offset + size(id).width / 2
      const targets = parentUnionsX(id)
      if (targets.length > 0) shifts.push(mean(targets) - centre)
      offset += size(id).width + PARTNER_GAP
    }
    return shifts.length > 0
      ? { block, order, left: mean(shifts), cost: spread(shifts) }
      : { block, order, left: dagreCentre - block.width / 2, cost: 0 }
  })
  const [forward, backward] = candidates
  const best = backward && forward && backward.cost < forward.cost ? backward : forward
  return best ?? { block, order: block.members, left: dagreCentre - block.width / 2 }
}

function unfoldCards(
  order: readonly string[],
  left: number,
  top: number,
  size: (id: string) => Size,
  positions: Map<string, Point>,
): ReadonlyMap<string, number> {
  const centres = new Map<string, number>()
  let x = left
  for (const id of order) {
    const { width } = size(id)
    positions.set(id, { x, y: top })
    centres.set(id, x + width / 2)
    x += width + PARTNER_GAP
  }
  return centres
}

/** Under the middle of its parents, or of its one parent; unions that would meet move apart. */
function unionCentres(
  block: MeasuredBlock,
  cardCentres: ReadonlyMap<string, number>,
  parents: ReadonlyMap<string, readonly string[]>,
  blockCentre: number,
): Map<string, number> {
  const wanted = block.unions.map((unionId) => {
    const xs = (parents.get(unionId) ?? []).flatMap((id) => cardCentres.get(id) ?? [])
    const x = xs.length > 0 ? (Math.min(...xs) + Math.max(...xs)) / 2 : blockCentre
    return { unionId, x }
  })
  wanted.sort((a, b) => a.x - b.x || a.unionId.localeCompare(b.unionId))
  const half = UNION_NODE_SIZE.width / 2
  const lefts = packRow(
    wanted.map(({ x }) => ({ width: UNION_NODE_SIZE.width, wantedLeft: x - half })),
    UNION_GAP,
  )
  return new Map(wanted.map(({ unionId }, index) => [unionId, (lefts[index] ?? 0) + half]))
}

const mean = (values: readonly number[]) =>
  values.reduce((total, value) => total + value, 0) / values.length

/** How far apart the values are: zero when they all agree. */
function spread(values: readonly number[]): number {
  const average = mean(values)
  return values.reduce((total, value) => total + (value - average) ** 2, 0)
}
