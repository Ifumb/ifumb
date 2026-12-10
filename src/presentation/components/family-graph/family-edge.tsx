import { BaseEdge, getSmoothStepPath, Position, type Edge, type EdgeProps } from '@xyflow/react'
import { UNION_NODE_SIZE } from '@/presentation/graph/graph-dimensions'

/**
 * Where the edge's horizontal segment runs, given by `edgeLanes` (absent, it runs halfway), and how
 * far from the middle of its card it leaves, given by `edgeExits` (absent, from the middle). A bar
 * lower than the top of the union it leads to runs through the union: the edge then meets the
 * union on its side, at that height.
 */
export type FamilyEdgeData = { readonly barY?: number; readonly exitOffset?: number }

export type FamilyFlowEdge = Edge<FamilyEdgeData, 'family'>

const UNION_HALF_WIDTH = UNION_NODE_SIZE.width / 2

/** A right-angled edge from its own point of its card, its horizontal segment on its union's bar. */
export function FamilyEdge({
  sourceX,
  sourceY,
  sourcePosition,
  targetX,
  targetY,
  targetPosition,
  data,
  style,
  markerEnd,
}: EdgeProps<FamilyFlowEdge>) {
  const startX = sourceX + (data?.exitOffset ?? 0)
  const barY = data?.barY
  const throughUnion = barY !== undefined && barY > targetY && startX !== targetX
  const fromLeft = startX < targetX
  const [path] = getSmoothStepPath({
    sourceX: startX,
    sourceY,
    sourcePosition,
    ...(throughUnion
      ? {
          targetX: fromLeft ? targetX - UNION_HALF_WIDTH : targetX + UNION_HALF_WIDTH,
          targetY: barY,
          targetPosition: fromLeft ? Position.Left : Position.Right,
        }
      : { targetX, targetY, targetPosition, centerY: barY }),
  })
  return <BaseEdge path={path} style={style} markerEnd={markerEnd} />
}
