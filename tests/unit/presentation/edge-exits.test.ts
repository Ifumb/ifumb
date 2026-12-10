import { describe, expect, it } from 'vitest'
import { edgeExits } from '@/presentation/graph/edge-exits'
import type { LaneNode } from '@/presentation/graph/edge-lanes'
import { EDGE_EXIT } from '@/presentation/graph/graph-dimensions'

const CARD = { width: 168, height: 136 }
const UNION = { width: 48, height: 48 }

const member = (id: string, centre: number): LaneNode => ({
  id,
  x: centre - CARD.width / 2,
  y: 0,
  ...CARD,
  union: false,
})
const union = (id: string, centre: number): LaneNode => ({
  id,
  x: centre - UNION.width / 2,
  y: 200,
  ...UNION,
  union: true,
})
const edge = (source: string, target: string) => ({ id: `${source}->${target}`, source, target })

describe('edgeExits', () => {
  it('lets the edge of a member with one union leave from the middle', () => {
    const exits = edgeExits([member('rose', 0), union('u1', 0)], [edge('rose', 'u1')])
    expect(exits.size).toBe(0)
  })

  it('gives each union of a member its own point, in the order of the unions', () => {
    const nodes = [member('rose', 0), union('left', -200), union('alone', 0), union('right', 200)]
    const exits = edgeExits(nodes, [
      edge('rose', 'right'),
      edge('rose', 'left'),
      edge('rose', 'alone'),
    ])
    expect(exits.get('rose->left')).toBe(-EDGE_EXIT.step)
    expect(exits.get('rose->alone')).toBe(0)
    expect(exits.get('rose->right')).toBe(EDGE_EXIT.step)
  })

  it('splits two unions on either side of the middle', () => {
    const nodes = [member('rose', 0), union('left', -100), union('right', 100)]
    const exits = edgeExits(nodes, [edge('rose', 'left'), edge('rose', 'right')])
    expect(exits.get('rose->left')).toBe(-EDGE_EXIT.step / 2)
    expect(exits.get('rose->right')).toBe(EDGE_EXIT.step / 2)
  })

  it('keeps every point on the card, however many unions', () => {
    const centres = [-400, -200, 0, 200, 400, 600, 800]
    const nodes = [member('hub', 0), ...centres.map((x, index) => union(`u${index}`, x))]
    const exits = edgeExits(
      nodes,
      centres.map((_, index) => edge('hub', `u${index}`)),
    )
    const offsets = [...exits.values()]
    const reach = CARD.width / 2 - EDGE_EXIT.margin
    expect(Math.min(...offsets)).toBeCloseTo(-reach)
    expect(Math.max(...offsets)).toBeCloseTo(reach)
  })

  it('breaks a tie between unions at the same place by edge id, the same on every render', () => {
    const nodes = [member('rose', 0), union('b', 0), union('a', 0)]
    const exits = edgeExits(nodes, [edge('rose', 'b'), edge('rose', 'a')])
    expect(exits.get('rose->a')).toBeLessThan(exits.get('rose->b')!)
  })

  it('leaves the edges towards children and towards hidden nodes alone', () => {
    const nodes = [member('rose', 0), union('u1', -100), union('u2', 100), member('kid', 0)]
    const exits = edgeExits(nodes, [edge('rose', 'u1'), edge('rose', 'hidden'), edge('u1', 'kid')])
    expect(exits.size).toBe(0)
  })
})
