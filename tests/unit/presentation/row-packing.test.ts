import { describe, expect, it } from 'vitest'
import { packRow } from '@/presentation/graph/row-packing'

const GAP = 10

describe('packRow', () => {
  it('leaves items that do not meet where they want to be', () => {
    expect(
      packRow(
        [
          { width: 50, wantedLeft: 0 },
          { width: 50, wantedLeft: 100 },
        ],
        GAP,
      ),
    ).toEqual([0, 100])
  })

  it('centres two siblings that want the same place on that place', () => {
    expect(
      packRow(
        [
          { width: 50, wantedLeft: 100 },
          { width: 50, wantedLeft: 100 },
        ],
        GAP,
      ),
    ).toEqual([70, 130])
  })

  it('merges a group that runs into the one before it, centred on what its items want', () => {
    const lefts = packRow(
      [
        { width: 50, wantedLeft: 0 },
        { width: 50, wantedLeft: 40 },
        { width: 50, wantedLeft: 40 },
      ],
      GAP,
    )
    const step = 50 + GAP
    const shifts = lefts.map((left, index) => left - [0, 40, 40][index]!)
    expect(lefts[1]! - lefts[0]!).toBeCloseTo(step)
    expect(lefts[2]! - lefts[1]!).toBeCloseTo(step)
    expect(shifts.reduce((total, shift) => total + shift, 0)).toBeCloseTo(0)
  })

  it('keeps the order and the gap between items', () => {
    const lefts = packRow(
      [
        { width: 30, wantedLeft: 5 },
        { width: 80, wantedLeft: 0 },
        { width: 20, wantedLeft: 0 },
      ],
      GAP,
    )
    expect(lefts[1]! - lefts[0]!).toBe(30 + GAP)
    expect(lefts[2]! - lefts[1]!).toBe(80 + GAP)
  })
})
