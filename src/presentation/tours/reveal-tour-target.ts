/** How many frames a revealed target gets to appear after its panel is opened. */
const REVEAL_FRAME_LIMIT = 10

type Disclosure = Element & Pick<HTMLElement, 'click'>

function isRendered(element: Element): boolean {
  return element.getClientRects().length > 0
}

/**
 * The visible button that shows and hides the nearest ancestor panel of `target`, found through
 * the disclosure contract (`aria-controls` naming the panel's id) rather than any knowledge of
 * the page, so every collapsible panel works the same way.
 */
function disclosureOf(target: Element, root: ParentNode): Disclosure | null {
  for (let panel = target.parentElement; panel; panel = panel.parentElement) {
    if (!panel.id) continue
    const button = root.querySelector<HTMLElement>(`[aria-controls="${panel.id}"]`)
    if (button && isRendered(button)) return button
  }
  return null
}

const isExpanded = (button: Disclosure) => button.getAttribute('aria-expanded') === 'true'

/** Whether a tour step can show its target: visible now, or inside a panel one can open. */
export function isReachable(target: Element | null, root: ParentNode): boolean {
  return !!target && (isRendered(target) || !!disclosureOf(target, root))
}

/**
 * Opens the collapsed panel holding each step's target (on a phone the graph tools sit behind
 * « Outils »), closes it again once a step no longer needs it, and leaves untouched any panel
 * the person had opened themselves.
 */
export function createTargetRevealer(
  root: ParentNode,
  nextFrame: () => Promise<void> = () =>
    new Promise((resolve) => requestAnimationFrame(() => resolve())),
) {
  let opened: Disclosure | null = null
  const close = () => {
    // reason: la page peut démonter le panneau avant la fermeture de la visite (navigation).
    if (opened && opened.isConnected !== false && isExpanded(opened)) opened.click()
    opened = null
  }
  return {
    /** Resolves to whether the target is visible once its panel had the time to open. */
    async show(target: Element | null): Promise<boolean> {
      const disclosure = target && disclosureOf(target, root)
      if (opened && opened !== disclosure) close()
      if (!target) return false
      if (!isRendered(target) && disclosure && !isExpanded(disclosure)) {
        disclosure.click()
        opened = disclosure
      }
      for (let frame = 0; frame < REVEAL_FRAME_LIMIT && !isRendered(target); frame++) {
        await nextFrame()
      }
      return isRendered(target)
    },
    restore: close,
  }
}
