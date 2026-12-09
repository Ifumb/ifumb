import { describe, expect, it } from 'vitest'
import { createTargetRevealer, isReachable } from '@/presentation/tours/reveal-tour-target'

type FakeElement = {
  id: string
  parentElement: FakeElement | null
  attributes: Map<string, string>
  rendered: boolean
  clicks: number
  getAttribute(name: string): string | null
  getClientRects(): { length: number }
  click(): void
}

function element(
  options: Partial<Pick<FakeElement, 'id' | 'parentElement' | 'rendered'>> & {
    attributes?: Record<string, string>
    onClick?: (self: FakeElement) => void
  } = {},
): FakeElement {
  const self: FakeElement = {
    id: options.id ?? '',
    parentElement: options.parentElement ?? null,
    attributes: new Map(Object.entries(options.attributes ?? {})),
    rendered: options.rendered ?? true,
    clicks: 0,
    getAttribute: (name) => self.attributes.get(name) ?? null,
    getClientRects: () => ({ length: self.rendered ? 1 : 0 }),
    click: () => {
      self.clicks++
      options.onClick?.(self)
    },
  }
  return self
}

/** A collapsible panel with its disclosure button and one tool inside, as on a phone. */
function collapsedPanel({ controllerRendered = true } = {}) {
  const panel = element({ id: 'graph-tools-panel', rendered: false })
  const tool = element({ parentElement: panel, rendered: false })
  const controller = element({
    rendered: controllerRendered,
    attributes: { 'aria-controls': 'graph-tools-panel', 'aria-expanded': 'false' },
    onClick: (self) => {
      const open = self.getAttribute('aria-expanded') !== 'true'
      self.attributes.set('aria-expanded', String(open))
      panel.rendered = open
      tool.rendered = open
    },
  })
  const root = {
    querySelector: (selector: string) =>
      selector === '[aria-controls="graph-tools-panel"]' ? controller : null,
  }
  return { panel, tool, controller, root: root as unknown as ParentNode }
}

const asElement = (fake: FakeElement) => fake as unknown as Element
const noWait = () => Promise.resolve()

describe('isReachable', () => {
  it('accepts a rendered target', () => {
    const { root } = collapsedPanel()
    expect(isReachable(asElement(element()), root)).toBe(true)
  })

  it('accepts a hidden target whose collapsed panel has a visible button', () => {
    const { tool, root } = collapsedPanel()
    expect(isReachable(asElement(tool), root)).toBe(true)
  })

  it('rejects a hidden target that no visible button can reveal', () => {
    const { tool, root } = collapsedPanel({ controllerRendered: false })
    expect(isReachable(asElement(tool), root)).toBe(false)
    expect(isReachable(null, root)).toBe(false)
  })
})

describe('createTargetRevealer', () => {
  it('leaves an already visible target alone', async () => {
    const { controller, root } = collapsedPanel()
    const revealer = createTargetRevealer(root, noWait)
    expect(await revealer.show(asElement(element()))).toBe(true)
    expect(controller.clicks).toBe(0)
  })

  it('opens the collapsed panel holding the target, once for consecutive steps', async () => {
    const { tool, panel, controller, root } = collapsedPanel()
    const sibling = element({ parentElement: panel, rendered: false })
    const revealer = createTargetRevealer(root, noWait)
    expect(await revealer.show(asElement(tool))).toBe(true)
    sibling.rendered = true
    expect(await revealer.show(asElement(sibling))).toBe(true)
    expect(controller.clicks).toBe(1)
    expect(controller.getAttribute('aria-expanded')).toBe('true')
  })

  it('closes the panel it opened when a later step is outside it', async () => {
    const { tool, controller, root } = collapsedPanel()
    const revealer = createTargetRevealer(root, noWait)
    await revealer.show(asElement(tool))
    expect(await revealer.show(asElement(element()))).toBe(true)
    expect(controller.getAttribute('aria-expanded')).toBe('false')
  })

  it('restores the panel it opened, but never one the person had opened', async () => {
    const opened = collapsedPanel()
    const revealer = createTargetRevealer(opened.root, noWait)
    await revealer.show(asElement(opened.tool))
    revealer.restore()
    expect(opened.controller.getAttribute('aria-expanded')).toBe('false')

    const already = collapsedPanel()
    already.controller.click()
    const untouched = createTargetRevealer(already.root, noWait)
    await untouched.show(asElement(already.tool))
    untouched.restore()
    expect(already.controller.getAttribute('aria-expanded')).toBe('true')
  })

  it('reports a target that stays hidden after waiting', async () => {
    const { tool, root } = collapsedPanel({ controllerRendered: false })
    let waits = 0
    const revealer = createTargetRevealer(root, () => {
      waits++
      return Promise.resolve()
    })
    expect(await revealer.show(asElement(tool))).toBe(false)
    expect(await revealer.show(null)).toBe(false)
    expect(waits).toBeGreaterThan(0)
  })
})
