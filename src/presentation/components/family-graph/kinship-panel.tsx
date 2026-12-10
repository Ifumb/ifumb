'use client'

import {
  PairToolPanel,
  type PairTool,
} from '@/presentation/components/family-graph/pair-tool-panel'
import { buttonClassName } from '@/presentation/components/ui/button'
import type { SelectOption } from '@/presentation/components/ui/labelled-select'
import type { KinshipResultViewModel } from '@/presentation/mappers/kinship-view-models'
import { KINSHIP_FAILED_MESSAGE } from '@/presentation/messages/graph-messages'

const KINSHIP_TOOL: PairTool = {
  endpoint: 'kinship',
  trigger: 'Chemin',
  title: 'Chemin de parenté',
  icon: 'branch',
  iconClassName: 'text-brand',
  submitClassName: `${buttonClassName('primary', 'sm')} flex-1`,
  failureMessage: KINSHIP_FAILED_MESSAGE,
}

type KinshipPanelProps = Readonly<{ treeId: string; people: readonly SelectOption[] }>

/** The legacy "Chemin de parenté" panel: the path between two members, put forward on the graph,
 * the role `FamilyGraphViewModel`'s server-computed `emphasis` played for the page it replaces. */
export function KinshipPanel({ treeId, people }: KinshipPanelProps) {
  return (
    <PairToolPanel<KinshipResultViewModel> treeId={treeId} people={people} tool={KINSHIP_TOOL}>
      {(result) => (
        <>
          <div className="space-y-0.5 rounded-lg bg-earth-ivory px-3 py-2">
            <p className="text-sm font-bold text-brand">{result.statement}</p>
            {result.facts.map((fact) => (
              <p key={fact.term} className="text-xs text-earth-bark">
                {fact.term} : {fact.detail}
              </p>
            ))}
          </div>
          {result.path.length > 0 && (
            <ol aria-label="Étapes du chemin" className="list-decimal space-y-1 pl-5 text-xs">
              {result.path.map((person) => (
                <li key={person.href} className="text-gray-700">
                  {person.name}
                </li>
              ))}
            </ol>
          )}
        </>
      )}
    </PairToolPanel>
  )
}
