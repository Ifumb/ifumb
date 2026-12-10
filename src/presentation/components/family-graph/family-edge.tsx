import { BaseEdge, getSmoothStepPath, type Edge, type EdgeProps } from '@xyflow/react'

/** Where the edge's horizontal segment runs, given by `edgeLanes`; absent, it runs halfway. */
export type FamilyEdgeData = { readonly barY?: number }

export type FamilyFlowEdge = Edge<FamilyEdgeData, 'family'>

/** A right-angled edge whose horizontal segment runs on its union's own bar. */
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
  const [path] = getSmoothStepPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    centerY: data?.barY,
  })
  return <BaseEdge path={path} style={style} markerEnd={markerEnd} />
}
