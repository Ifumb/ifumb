'use client'

import {
  PairToolPanel,
  type PairTool,
} from '@/presentation/components/family-graph/pair-tool-panel'
import type { SelectOption } from '@/presentation/components/ui/labelled-select'
import type { CommonAncestorsViewModel } from '@/presentation/mappers/common-ancestors-view-models'
import { COMPUTATION_FAILED_MESSAGE } from '@/presentation/messages/common-messages'

const ANCESTORS_TITLE = 'Ancêtres communs'

/** Sky-blue like its legacy counterpart, where « Chemin de parenté » stays brand-coloured. */
const ANCESTORS_TOOL: PairTool = {
  endpoint: 'ancestors',
  trigger: 'Ancêtres',
  title: ANCESTORS_TITLE,
  icon: 'people',
  iconClassName: 'text-sky-500',
  activeTriggerClassName: 'border-sky-700 bg-sky-700 text-white',
  submitClassName:
    'min-h-8 flex-1 rounded-lg bg-sky-700 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-sky-800 disabled:cursor-not-allowed disabled:opacity-40',
  failureMessage: COMPUTATION_FAILED_MESSAGE,
}

type CommonAncestorsPanelProps = Readonly<{ treeId: string; people: readonly SelectOption[] }>

/** The legacy "Ancêtres communs" panel: the ancestors two members share, put forward on the graph. */
export function CommonAncestorsPanel({ treeId, people }: CommonAncestorsPanelProps) {
  return (
    <PairToolPanel<CommonAncestorsViewModel> treeId={treeId} people={people} tool={ANCESTORS_TOOL}>
      {(result) => (
        <>
          <p className="text-sm font-semibold text-gray-800">{result.statement}</p>
          {result.ancestors.length > 0 && (
            <ul aria-label={ANCESTORS_TITLE} className="space-y-1.5">
              {result.ancestors.map((ancestor) => (
                <li key={ancestor.href} className="rounded-lg bg-earth-ivory px-2.5 py-2 text-xs">
                  <p className="font-semibold text-gray-800">{ancestor.name}</p>
                  <p className="text-gray-500">{ancestor.distances}</p>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </PairToolPanel>
  )
}
