'use client'

import { GraphGuidedTour } from './graph-guided-tour'
import '@xyflow/react/dist/style.css'
import {
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  type NodeTypes,
  type ReactFlowProps,
} from '@xyflow/react'
import { useMemo, useState } from 'react'
import { useGraphPositions } from '@/presentation/components/family-graph/use-graph-positions'
import { useOpeningFit } from '@/presentation/components/family-graph/use-opening-fit'
import { GraphInteractionControls } from '@/presentation/components/family-graph/graph-interaction-controls'
import type { FamilyGraphPresentationProps } from '@/presentation/components/family-graph/graph-presentation-props'
import { CrossTreeBranchProvider } from '@/presentation/components/family-graph/cross-tree-branch-context'
import { GraphFiltersPanel } from '@/presentation/components/family-graph/graph-filters-panel'
import { GraphStatus } from '@/presentation/components/family-graph/graph-status'
import { GraphToolbar } from '@/presentation/components/family-graph/graph-toolbar'
import { GraphToolEmphasisProvider } from '@/presentation/components/family-graph/graph-tool-emphasis-context'
import { GraphToolsToggle } from '@/presentation/components/family-graph/graph-tools-toggle'
import { MemberNode } from '@/presentation/components/family-graph/member-node'
import { PivotBanner } from '@/presentation/components/family-graph/pivot-banner'
import { PivotProvider } from '@/presentation/components/family-graph/pivot-context'
import { UnionNode } from '@/presentation/components/family-graph/union-node'
import { useCrossTreeBranches } from '@/presentation/components/family-graph/use-cross-tree-branches'
import { useGraphCentring } from '@/presentation/components/family-graph/use-graph-centring'
import { usePivot } from '@/presentation/components/family-graph/use-pivot'
import { useFlowNodes, toFlowEdge, type NodeSets } from './flow-nodes'
import { filterOptions, NO_FILTERS, visibleNodeIds } from '@/presentation/graph/graph-filters'

const NODE_TYPES: NodeTypes = { member: MemberNode, union: UnionNode }

const ARIA_LABELS = {
  'controls.ariaLabel': 'Contrôles du graphe',
  'controls.zoomIn.ariaLabel': 'Zoom avant',
  'controls.zoomOut.ariaLabel': 'Zoom arrière',
  'controls.fitView.ariaLabel': 'Ajuster la vue',
}

const BACKGROUND_DOT_COLOR = 'var(--color-earth-sand)'

// reason: déplacer les nœuds ajuste seulement la vue locale ; les relations restent immuables.
const FLOW_PROPS = {
  nodeTypes: NODE_TYPES,
  fitView: true,
  minZoom: 0.1,
  nodesDraggable: false,
  nodesConnectable: false,
  nodesFocusable: false,
  edgesFocusable: false,
  elementsSelectable: false,
  disableKeyboardA11y: true,
  ariaLabelConfig: ARIA_LABELS,
} satisfies ReactFlowProps

type FamilyGraphProps = FamilyGraphPresentationProps

/** The interactive family graph: read-only nodes, zoom, centring on a member and filters. */
export function FamilyGraph(props: FamilyGraphProps) {
  return (
    <ReactFlowProvider>
      <FamilyGraphCanvas {...props} />
    </ReactFlowProvider>
  )
}

// reason: le JSX compose les contrôles autour du canevas en conservant leurs états locaux.
function FamilyGraphCanvas({
  graph: initialGraph,
  tools,
  result,
  initialPivot = null,
  actions,
  connections,
}: FamilyGraphProps) {
  const branches = useCrossTreeBranches(initialGraph)
  const pivot = usePivot(branches.graph, initialPivot)
  const [toolEmphasis, setToolEmphasis] = useState<readonly string[] | null>(null)
  // reason: a branch toggle or a pivot move replaces the graph with one a stale emphasis may no
  // longer apply to — adjusted during render, the same pattern usePivot resets its own state with.
  const [seenGraph, setSeenGraph] = useState(pivot.graph)
  if (pivot.graph !== seenGraph) {
    setSeenGraph(pivot.graph)
    setToolEmphasis(null)
  }
  const graph = useMemo(
    () => (toolEmphasis ? { ...pivot.graph, emphasis: toolEmphasis } : pivot.graph),
    [pivot.graph, toolEmphasis],
  )
  const [filters, setFilters] = useState(NO_FILTERS)
  const options = useMemo(() => filterOptions(graph.nodes), [graph.nodes])
  const visible = useMemo(() => visibleNodeIds(graph.nodes, graph.edges, filters), [graph, filters])
  const { inFocus, centre, reset } = useGraphCentring(graph.edges)

  return (
    <div className="family-graph">
      {pivot.pivot && (
        <PivotBanner
          pivot={pivot.pivot}
          pending={pivot.pending}
          onExpandAncestors={pivot.expandAncestors}
          onExpandDescendants={pivot.expandDescendants}
          onCollapseDescendants={pivot.collapseDescendants}
          onQuit={pivot.quit}
        />
      )}
      <div className="family-graph-canvas-area">
        <GraphToolEmphasisProvider value={{ setEmphasis: setToolEmphasis }}>
          <GraphGuidedTour graph={graph} canCreate={Boolean(actions)} />
          <div className="graph-primary-tools">
            {actions}
            <GraphToolbar nodes={graph.nodes} visible={visible} onCentre={centre} onReset={reset} />
          </div>
          <GraphToolsToggle>
            <GraphFiltersPanel options={options} filters={filters} onChange={setFilters} />
            {tools}
            {connections}
          </GraphToolsToggle>
          <div className="graph-status">
            <GraphStatus nodes={graph.nodes} visible={visible} total={graph.memberCount} />
          </div>
          <div className="graph-result">{result}</div>
          {(branches.error ?? pivot.error) && (
            <p
              role="alert"
              className="absolute bottom-4 left-16 z-20 rounded bg-white p-3 text-brand-dark"
            >
              {branches.error ?? pivot.error}
            </p>
          )}
          <PivotProvider value={{ activate: pivot.activate }}>
            <CrossTreeBranchProvider
              value={{
                expandedLinkIds: branches.expandedLinkIds,
                pendingLinkId: branches.pendingLinkId,
                onToggle: branches.toggle,
              }}
            >
              <GraphCanvas
                key={graph.nodes.map((node) => node.id).join('|')}
                graph={graph}
                visible={visible}
                inFocus={inFocus}
              />
            </CrossTreeBranchProvider>
          </PivotProvider>
        </GraphToolEmphasisProvider>
      </div>
    </div>
  )
}

type GraphCanvasProps = FamilyGraphProps & Omit<NodeSets, 'emphasis'>

// reason: les contrôles partagent les états locaux de verrouillage et de placement.
function GraphCanvas({ graph, visible, inFocus }: GraphCanvasProps) {
  const [minimap, setMinimap] = useState(false)
  const [locked, setLocked] = useState(false)
  const layout = useGraphPositions()
  const nodes = useFlowNodes(graph, visible, inFocus)
  const edges = useMemo(() => graph.edges.map(toFlowEdge), [graph.edges])
  const [openingFit, frameOnMount] = useOpeningFit(graph.nodes)

  return (
    <div ref={frameOnMount} className="graph-canvas">
      <ReactFlow
        nodes={nodes.map((node) => ({
          ...node,
          position: layout.positions[node.id] ?? node.position,
        }))}
        edges={edges}
        {...FLOW_PROPS}
        fitViewOptions={openingFit}
        onNodesChange={layout.onNodesChange}
        nodesDraggable={!locked}
        panOnDrag={!locked}
        zoomOnScroll={!locked}
        zoomOnPinch={!locked}
      >
        <Background color={BACKGROUND_DOT_COLOR} gap={20} />
        <Controls
          showInteractive={false}
          showZoom={false}
          showFitView={false}
          position="bottom-left"
        >
          <GraphInteractionControls
            locked={locked}
            onToggle={() => setLocked(!locked)}
            onResetLayout={layout.reset}
          />
        </Controls>
        {minimap && <MiniMap pannable zoomable nodeColor="var(--color-earth-sand)" />}
      </ReactFlow>
      <button
        type="button"
        className="graph-minimap-toggle"
        aria-pressed={minimap}
        onClick={() => setMinimap(!minimap)}
      >
        {minimap ? 'Masquer la minimap' : 'Afficher minimap'}
      </button>
    </div>
  )
}
