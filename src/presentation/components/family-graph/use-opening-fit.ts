import { useCallback, useRef, useState } from 'react'
import type { FitViewOptions } from '@xyflow/react'
import { PHONE_MEDIA_QUERY } from '@/presentation/components/ui/phone-media-query'
import type { PositionedNode } from '@/presentation/graph/family-graph-types'
import { OVERVIEW_FIT } from '@/presentation/graph/graph-dimensions'
import { openingFrameNodeIds } from '@/presentation/graph/opening-frame'

/**
 * How the graph frames itself when it opens: the readable overview, except on a phone where a
 * family too wide for the screen opens on its oldest generations (see `openingFrameNodeIds`)
 * instead of a cut-off middle. Decided once, when the canvas mounts — before React Flow measures
 * its nodes, which is when it applies the framing. Give the callback, as its `ref`, to the element
 * around the graph.
 */
export function useOpeningFit(nodes: readonly PositionedNode[]) {
  const [fit, setFit] = useState<FitViewOptions>(OVERVIEW_FIT)
  const decided = useRef(false)
  const frameOnMount = useCallback(
    (canvas: HTMLElement | null) => {
      if (!canvas || decided.current) return
      decided.current = true
      if (!window.matchMedia(PHONE_MEDIA_QUERY).matches) return
      const frame = openingFrameNodeIds(nodes, canvas.getBoundingClientRect())
      if (frame) setFit({ ...OVERVIEW_FIT, nodes: frame.map((id) => ({ id })) })
    },
    [nodes],
  )
  return [fit, frameOnMount] as const
}
