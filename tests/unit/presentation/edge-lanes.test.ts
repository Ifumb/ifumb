import { describe, expect, it } from 'vitest'
import { edgeLanes, type LaneNode } from '@/presentation/graph/edge-lanes'
import { EDGE_BAR } from '@/presentation/graph/graph-dimensions'

const CARD = { width: 100, height: 100 }
const UNION = { width: 40, height: 40 }
const PARENT_ROW = 0
const UNION_ROW = 200
const CHILD_ROW = 400

/** A member card whose centre sits at `centre`. */
const member = (id: string, centre: number, y = PARENT_ROW): LaneNode => ({
  id,
  x: centre - CARD.width / 2,
  y,
  ...CARD,
  union: false,
})
const union = (id: string, centre: number): LaneNode => ({
  id,
  x: centre - UNION.width / 2,
  y: UNION_ROW,
  ...UNION,
  union: true,
})
const edge = (source: string, target: string) => ({ id: `${source}->${target}`, source, target })

const throughUnion = UNION_ROW + UNION.height / 2
const firstLaneAbove = UNION_ROW - EDGE_BAR.clearance
const firstLaneBelow = UNION_ROW + UNION.height + EDGE_BAR.clearance

describe('edgeLanes', () => {
  it('joins the parents of one union on a single bar through its middle', () => {
    const lanes = edgeLanes(
      [member('a', 0), member('b', 200), union('u', 100)],
      [edge('a', 'u'), edge('b', 'u')],
    )
    expect([lanes.get('a->u'), lanes.get('b->u')]).toEqual([throughUnion, throughUnion])
  })

  it('joins the children of one union on a single bar just below it', () => {
    const lanes = edgeLanes(
      [union('u', 100), member('c', 0, CHILD_ROW), member('d', 200, CHILD_ROW)],
      [edge('u', 'c'), edge('u', 'd')],
    )
    expect([lanes.get('u->c'), lanes.get('u->d')]).toEqual([firstLaneBelow, firstLaneBelow])
  })

  it('moves apart, above their unions, the bars of two unions whose spans overlap', () => {
    const lanes = edgeLanes(
      [member('a', 0), member('b', 300), union('u', 200), union('v', 100)],
      [edge('a', 'u'), edge('b', 'v')],
    )
    expect(lanes.get('a->u')).toBe(firstLaneAbove)
    expect(lanes.get('b->v')).toBe(firstLaneAbove - EDGE_BAR.laneStep)
  })

  it('keeps bars that do not overlap on the same lane', () => {
    const lanes = edgeLanes(
      [member('a', 0), member('b', 400), union('u', 100), union('v', 300)],
      [edge('a', 'u'), edge('b', 'v')],
    )
    expect([lanes.get('a->u'), lanes.get('b->v')]).toEqual([throughUnion, throughUnion])
  })

  it('gives no lane to a member straight above its union', () => {
    const lanes = edgeLanes(
      [member('a', 0), member('b', 300), member('c', 150), union('u', 200), union('v', 150)],
      [edge('a', 'u'), edge('b', 'u'), edge('c', 'v')],
    )
    expect([lanes.get('a->u'), lanes.get('c->v')]).toEqual([firstLaneAbove, throughUnion])
  })

  it('never brings a bar closer to a card than the clearance', () => {
    const nodes = [0, 1, 2, 3, 4, 5, 6, 7].flatMap((index) => [
      member(`p${index}`, index * 10),
      union(`u${index}`, 1_000 - index * 10),
    ])
    const lanes = edgeLanes(
      nodes,
      [0, 1, 2, 3, 4, 5, 6, 7].map((index) => edge(`p${index}`, `u${index}`)),
    )
    const highest = Math.min(...lanes.values())
    expect(highest).toBe(PARENT_ROW + CARD.height + EDGE_BAR.clearance)
  })

  it('leaves out an edge whose node is hidden', () => {
    const lanes = edgeLanes([member('a', 0), union('u', 100)], [edge('a', 'u'), edge('b', 'u')])
    expect([...lanes.keys()]).toEqual(['a->u'])
  })

  it('gives the same lanes whatever the order of the edges', () => {
    const nodes = [member('a', 0), member('b', 300), union('u', 200), union('v', 100)]
    const forward = edgeLanes(nodes, [edge('a', 'u'), edge('b', 'v')])
    const backward = edgeLanes(nodes, [edge('b', 'v'), edge('a', 'u')])
    expect(Object.fromEntries(backward)).toEqual(Object.fromEntries(forward))
  })
})

describe('edgeLanes through unions', () => {
  it('lifts above its union a parents bar that would cross another union of its row', () => {
    const nodes = [member('a', 0), member('b', 400), union('u', 200), union('v', 100)]
    const lanes = edgeLanes(nodes, [edge('a', 'u'), edge('b', 'u'), edge('a', 'v')])
    expect(lanes.get('a->u')).toBe(firstLaneAbove)
    expect(lanes.get('b->u')).toBe(firstLaneAbove)
    expect(lanes.get('a->v')).toBe(throughUnion)
  })
})

describe('edgeLanes with points of departure', () => {
  it('measures a bar from where each parent edge leaves its card', () => {
    const nodes = [member('rose', 0), member('yao', 300), union('u1', 150), union('u2', -30)]
    const edges = [edge('rose', 'u1'), edge('yao', 'u1'), edge('rose', 'u2')]
    const together = edgeLanes(nodes, edges)
    const apart = edgeLanes(
      nodes,
      edges,
      new Map([
        ['rose->u2', -20],
        ['rose->u1', 20],
      ]),
    )
    expect(together.get('rose->u2')).not.toBe(together.get('rose->u1'))
    expect(apart.get('rose->u2')).toBe(apart.get('rose->u1'))
  })
})
