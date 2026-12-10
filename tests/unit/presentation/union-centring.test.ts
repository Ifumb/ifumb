import { describe, expect, it } from 'vitest'
import { UNION_GAP, UNION_NODE_SIZE } from '@/presentation/graph/graph-dimensions'
import { layoutNodes } from '@/presentation/graph/layout-family-graph'
import { centreUnionsOnChildren } from '@/presentation/graph/union-centring'
import { familyOf } from '@tests/support/graph-fixtures'
import { boxOf, centreX } from '@tests/support/graph-geometry'

const CARD = { width: 100, height: 100 }
const UNION = UNION_NODE_SIZE
const half = UNION.width / 2
const size = (id: string) => (id.startsWith('u') ? UNION : CARD)
const edge = (source: string, target: string) => ({ id: `${source}->${target}`, source, target })

/** Two parents, centres 0 and 300, their union at `unionCentre`, one child centred at `child`. */
function couple(unionCentre: number, child: number) {
  return new Map([
    ['a', { x: -50, y: 0 }],
    ['b', { x: 250, y: 0 }],
    ['u', { x: unionCentre - half, y: 200 }],
    ['kid', { x: child - 50, y: 400 }],
  ])
}
const coupleEdges = [edge('a', 'u'), edge('b', 'u'), edge('u', 'kid')]
const centreOf = (positions: Map<string, { x: number }>, id: string) =>
  (positions.get(id)?.x ?? 0) + size(id).width / 2

describe('centreUnionsOnChildren', () => {
  it('moves a union along its parents line until it sits over its child', () => {
    const positions = couple(150, 120)
    centreUnionsOnChildren(positions, { unionIds: ['u'], edges: coupleEdges, size })
    expect(centreOf(positions, 'u')).toBe(120)
    expect(positions.get('u')?.y).toBe(200)
  })

  it('stops a clearance in from the point a parent edge leaves from', () => {
    const positions = couple(150, -80)
    centreUnionsOnChildren(positions, { unionIds: ['u'], edges: coupleEdges, size })
    expect(centreOf(positions, 'u')).toBe(half + UNION_GAP)
  })

  it('keeps clear of another union of its row', () => {
    const positions = couple(150, 100)
    positions.set('v', { x: 60 - half, y: 200 })
    centreUnionsOnChildren(positions, { unionIds: ['u', 'v'], edges: coupleEdges, size })
    expect(centreOf(positions, 'u')).toBe(60 + UNION.width + UNION_GAP)
  })

  it('leaves a union of one parent straight under that parent', () => {
    const positions = new Map([
      ['a', { x: -50, y: 0 }],
      ['u', { x: -half, y: 200 }],
      ['kid', { x: 70, y: 400 }],
    ])
    centreUnionsOnChildren(positions, {
      unionIds: ['u'],
      edges: [edge('a', 'u'), edge('u', 'kid')],
      size,
    })
    expect(centreOf(positions, 'u')).toBe(0)
  })

  it('sets each union of a twice-married parent over its only child', () => {
    const tree = familyOf([
      { parents: ['JeanRobert', 'Rose'], children: ['Cedric'] },
      { parents: ['Rose', 'Yao'], children: ['Germain'] },
    ])
    const boxes = new Map(layoutNodes(tree.nodes, tree.edges).map((node) => [node.id, boxOf(node)]))
    const centre = (id: string) => centreX(boxes.get(id)!)
    expect(centre('union_u0')).toBeCloseTo(centre('member_Cedric'))
    expect(centre('union_u1')).toBeCloseTo(centre('member_Germain'))
  })
})
