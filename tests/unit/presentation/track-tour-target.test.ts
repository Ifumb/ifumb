import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Driver } from 'driver.js'
import { trackTourTarget } from '@/presentation/tours/track-tour-target'

type Bounds = { x: number; y: number; width: number; height: number }

const START: Bounds = { x: 619, y: 369, width: 168, height: 136 }
const MOVED: Bounds = { x: 510, y: 315, width: 168, height: 136 }

let frames: FrameRequestCallback[] = []

function runFrames(count: number) {
  for (let index = 0; index < count; index++) {
    const pending = frames
    frames = []
    pending.forEach((callback) => callback(0))
  }
}

function fakeTour(bounds: { current: Bounds }) {
  const refresh = vi.fn()
  const target = { getBoundingClientRect: () => bounds.current }
  const tour = { getActiveElement: () => target, refresh } as unknown as Driver
  return { tour, refresh }
}

describe('trackTourTarget', () => {
  beforeEach(() => {
    frames = []
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      frames.push(callback)
      return frames.length
    })
    vi.stubGlobal('cancelAnimationFrame', () => {
      frames = []
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('refreshes once more after the target stops moving, then stays idle', () => {
    const bounds = { current: START }
    const { tour, refresh } = fakeTour(bounds)
    trackTourTarget(tour)

    runFrames(1)
    bounds.current = MOVED
    runFrames(1)
    const callsWhileMoving = refresh.mock.calls.length
    runFrames(5)

    expect([callsWhileMoving, refresh.mock.calls.length]).toEqual([2, 3])
  })

  it('stops polling once the returned cleanup runs', () => {
    const bounds = { current: START }
    const { tour, refresh } = fakeTour(bounds)
    const stop = trackTourTarget(tour)

    stop()
    runFrames(3)

    expect(refresh).not.toHaveBeenCalled()
  })
})
