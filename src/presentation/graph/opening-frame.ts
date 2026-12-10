import { getViewportForBounds } from '@xyflow/react'
import { isMemberNode, type PositionedNode } from '@/presentation/graph/family-graph-types'
import { nodeSize, OVERVIEW_FIT } from '@/presentation/graph/graph-dimensions'

type Size = Readonly<{ width: number; height: number }>

/**
 * The nodes the graph opens on. Null when the whole family fits the screen at the readable
 * opening zoom: the default framing then shows it all. Otherwise the oldest generations, whole
 * rows from the top, as many as fit — at least the first one — so a person on a small screen
 * starts from the founders rather than from a cut-off middle of the tree.
 */
export function openingFrameNodeIds(
  nodes: readonly PositionedNode[],
  screen: Size,
): readonly string[] | null {
  const rows = [...new Set(nodes.filter(isMemberNode).map((node) => node.position.y))].sort(
    (a, b) => a - b,
  )
  const top = rows[0]
  if (top === undefined || fits(nodes, screen)) return null

  let frame = nodesBetween(nodes, top, top)
  for (const row of rows.slice(1)) {
    const next = nodesBetween(nodes, top, row)
    if (!fits(next, screen)) break
    frame = next
  }
  return frame.map((node) => node.id)
}

/** Members of the rows from `top` to `bottom`, and the unions drawn between them. */
function nodesBetween(nodes: readonly PositionedNode[], top: number, bottom: number) {
  return nodes.filter((node) => node.position.y >= top && node.position.y <= bottom)
}

function fits(nodes: readonly PositionedNode[], screen: Size): boolean {
  const { zoom } = getViewportForBounds(
    boundsOf(nodes),
    screen.width,
    screen.height,
    0,
    Number.POSITIVE_INFINITY,
    OVERVIEW_FIT.padding,
  )
  return zoom >= OVERVIEW_FIT.minZoom
}

function boundsOf(nodes: readonly PositionedNode[]) {
  const edges = nodes.map((node) => {
    const { width, height } = nodeSize(node)
    return { ...node.position, right: node.position.x + width, bottom: node.position.y + height }
  })
  const x = Math.min(...edges.map((edge) => edge.x))
  const y = Math.min(...edges.map((edge) => edge.y))
  return {
    x,
    y,
    width: Math.max(...edges.map((edge) => edge.right)) - x,
    height: Math.max(...edges.map((edge) => edge.bottom)) - y,
  }
}
