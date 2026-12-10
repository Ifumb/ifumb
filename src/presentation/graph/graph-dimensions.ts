import type { GraphNodeData } from '@/presentation/graph/family-graph-types'

/** Node sizes shared by the server layout and the client rendering, which must agree. */
export const MEMBER_NODE_SIZE = { width: 168, height: 136 } as const
export const UNION_NODE_SIZE = { width: 48, height: 48 } as const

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
