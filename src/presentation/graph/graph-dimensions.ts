import type { GraphNodeData } from '@/presentation/graph/family-graph-types'

/** Node sizes shared by the server layout and the client rendering, which must agree. */
export const MEMBER_NODE_SIZE = { width: 168, height: 136 } as const
export const UNION_NODE_SIZE = { width: 48, height: 48 } as const

/**
 * The horizontal bars that join a union to its parents (above it) and to its children (below it).
 * Bars of different unions that would overlap are moved apart, one lane each.
 */
export const EDGE_BAR = {
  /** Space kept between a bar and the card or union it runs next to. */
  clearance: 14,
  /** Vertical step between two lanes. */
  laneStep: 12,
  /** Lanes the space between two rows is sized for; more bars than that share the last one. */
  lanes: 4,
} as const

/** Where the edges of a member with several unions leave its card: one point per union. */
export const EDGE_EXIT = {
  /** Horizontal step between two points. */
  step: 32,
  /** Space kept free on each side of the card, so no edge leaves from its very edge. */
  margin: 24,
} as const

/** Space between two rows of the layout: room for every lane, plus a clearance on each side. */
export const RANK_GAP = 2 * EDGE_BAR.clearance + (EDGE_BAR.lanes - 1) * EDGE_BAR.laneStep

/** Space between two partners side by side; their union sits under it, not between them. */
export const PARTNER_GAP = 24

/** Space between two blocks of partners on the same row. */
export const BLOCK_GAP = 50

/** Space kept between two unions of one couple that would otherwise sit at the same place. */
export const UNION_GAP = EDGE_BAR.clearance

/** Extra height reserved under a member card for its row of cross-tree bridge buttons (module 3.3). */
export const BRIDGE_BUTTONS_HEIGHT = 52

/** A member node's full height, wider than `MEMBER_NODE_SIZE.height` once it has a bridge to show. */
export function memberNodeHeight(bridgeLinkCount: number, hasPivot = false): number {
  return (
    MEMBER_NODE_SIZE.height +
    bridgeLinkCount * BRIDGE_BUTTONS_HEIGHT +
    (hasPivot ? PIVOT_BUTTON_HEIGHT : 0)
  )
}

/** The size a node is drawn at, which the layout and the opening frame both rely on. */
export function nodeSize(node: Readonly<{ data: GraphNodeData }>): Readonly<{
  width: number
  height: number
}> {
  if (node.data.kind !== 'member') return UNION_NODE_SIZE
  return {
    width: MEMBER_NODE_SIZE.width,
    height: memberNodeHeight(node.data.bridgeLinks.length, node.data.pivotMemberId !== null),
  }
}

// reason: une cible de 44 px reste supérieure à 24 px au zoom initial minimal de 0,6.
export const PIVOT_BUTTON_HEIGHT = 48

/**
 * The opening view: fits the family, but never below a zoom where names stay readable. A large
 * tree then opens on its middle, and the "Ajuster la vue" control still shows it whole.
 */
export const OVERVIEW_FIT = { padding: 0.2, minZoom: 0.6, maxZoom: 1 } as const

/** A centred member and their close relatives, never zoomed in beyond the natural size. */
export const CENTRED_FIT = { padding: 0.2, maxZoom: 1 } as const
