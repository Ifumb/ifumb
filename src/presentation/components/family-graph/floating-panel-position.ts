const VIEWPORT_MARGIN = 16
const GAP = 4
/** Below this much room under its button, a panel opens upward if there is more room there. */
const MIN_PANEL_ROOM = 160

/** CSS position of a fixed panel: anchored by its top or by its bottom, never both. */
export type FloatingPanelPosition = {
  readonly top: number | undefined
  readonly bottom: number | undefined
  readonly right: number
  readonly maxHeight: number
}

/** Before the first measurement, the panel is not shown yet. */
export const UNMEASURED_PANEL_POSITION: FloatingPanelPosition = {
  top: 0,
  bottom: undefined,
  right: 0,
  maxHeight: 0,
}

type Viewport = Readonly<{ width: number; height: number }>

/**
 * Anchors a floating panel to its trigger button, right-aligned to it, capping its height to the
 * room actually left before the edge of the viewport (module: mobile parity) — a fixed-position
 * panel does not scroll with the page. It opens below the button, unless the button sits low on a
 * short screen (a phone, the graph tools column) and there is more room above: it then opens
 * upward, as the graph tool listbox does, so none of its fields ends up out of reach.
 */
export function floatingPanelPosition(
  rect: DOMRect,
  viewport: Viewport = { width: window.innerWidth, height: window.innerHeight },
): FloatingPanelPosition {
  const right = viewport.width - rect.right
  const roomBelow = viewport.height - rect.bottom - GAP - VIEWPORT_MARGIN
  const roomAbove = rect.top - GAP - VIEWPORT_MARGIN
  if (roomBelow < MIN_PANEL_ROOM && roomAbove > roomBelow) {
    return { top: undefined, bottom: viewport.height - rect.top + GAP, right, maxHeight: roomAbove }
  }
  return { top: rect.bottom + GAP, bottom: undefined, right, maxHeight: roomBelow }
}
