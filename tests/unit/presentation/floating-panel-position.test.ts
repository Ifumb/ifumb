import { describe, expect, it } from 'vitest'
import { floatingPanelPosition } from '@/presentation/components/family-graph/floating-panel-position'

const PHONE = { width: 375, height: 600 }

function button(top: number, height = 44, right = 360): DOMRect {
  return { top, bottom: top + height, right, left: right - 100, height, width: 100 } as DOMRect
}

describe('floatingPanelPosition', () => {
  it('opens below its button, right-aligned, using the room left down to the screen edge', () => {
    expect(floatingPanelPosition(button(100), PHONE)).toEqual({
      top: 148,
      bottom: undefined,
      right: 15,
      maxHeight: 436,
    })
  })

  it('opens above a button near the bottom of a short screen, so no field is out of reach', () => {
    const position = floatingPanelPosition(button(500), PHONE)
    expect(position.top).toBeUndefined()
    expect(position.bottom).toBe(104)
    expect(position.maxHeight).toBe(480)
  })

  it('keeps opening below when there is still more room there than above', () => {
    const position = floatingPanelPosition(button(40, 44), { width: 375, height: 260 })
    expect(position.top).toBe(88)
    expect(position.bottom).toBeUndefined()
    expect(position.maxHeight).toBe(156)
  })
})
