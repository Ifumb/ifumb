'use client'

import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { toasts } from '@/presentation/feedback/toast-store'
import {
  floatingPanelPosition,
  UNMEASURED_PANEL_POSITION,
} from '@/presentation/components/family-graph/floating-panel-position'
import { useGraphToolEmphasis } from '@/presentation/components/family-graph/graph-tool-emphasis-context'
import { GraphToolSelect } from '@/presentation/components/family-graph/graph-tool-select'
import { graphToolTriggerClassName } from '@/presentation/components/family-graph/graph-tool-trigger'
import { usePopoverDismissal } from '@/presentation/components/family-graph/use-popover-dismissal'
import { Button } from '@/presentation/components/ui/button'
import { Icon, type IconName } from '@/presentation/components/ui/icon'
import type { SelectOption } from '@/presentation/components/ui/labelled-select'

/** A question asked about two members of the tree, answered by one of the graph API routes. */
export type PairTool = {
  /** The route under `/api/tree/[id]/graph/`, also the prefix of the panel's element ids. */
  readonly endpoint: 'kinship' | 'ancestors'
  readonly trigger: string
  readonly title: string
  readonly icon: IconName
  readonly iconClassName: string
  readonly activeTriggerClassName?: string
  readonly submitClassName: string
  readonly failureMessage: string
}

type PairResult = { readonly emphasis: readonly string[] }

type PairToolPanelProps<T extends PairResult> = Readonly<{
  treeId: string
  people: readonly SelectOption[]
  tool: PairTool
  /** How the answer reads inside the panel. */
  children: (result: T) => ReactNode
}>

const CHOOSE = '— Choisir —'

/**
 * A floating graph tool comparing two members (module: graph tools parity): it computes and shows
 * its answer in place, never a page navigation, and puts the members it names forward on the
 * graph through the shared tool-emphasis context. A failure is told by an error toast.
 */
// reason: le JSX garde ensemble la structure sémantique, ses libellés et les états de ce composant.
export function PairToolPanel<T extends PairResult>({
  treeId,
  people,
  tool,
  children,
}: PairToolPanelProps<T>) {
  const { setEmphasis } = useGraphToolEmphasis()
  const [open, setOpen] = useState(false)
  const [firstId, setFirstId] = useState('')
  const [secondId, setSecondId] = useState('')
  const [result, setResult] = useState<T | null>(null)
  const [loading, setLoading] = useState(false)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const [position, setPosition] = useState(UNMEASURED_PANEL_POSITION)

  useLayoutEffect(() => {
    if (!open || !buttonRef.current) return
    setPosition(floatingPanelPosition(buttonRef.current.getBoundingClientRect()))
  }, [open])

  const canSearch = firstId !== '' && secondId !== '' && firstId !== secondId

  async function search() {
    if (!canSearch) return
    setLoading(true)
    setResult(null)
    try {
      const params = new URLSearchParams({ first: firstId, second: secondId })
      const response = await fetch(`/api/tree/${treeId}/graph/${tool.endpoint}?${params}`)
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      const body = (await response.json()) as { readonly result: T }
      setResult(body.result)
      setEmphasis(body.result.emphasis)
    } catch {
      toasts.show('error', tool.failureMessage)
    } finally {
      setLoading(false)
    }
  }

  function selectMember(which: 'first' | 'second', value: string) {
    if (which === 'first') setFirstId(value)
    else setSecondId(value)
    setResult(null)
    setEmphasis(null)
  }

  const reset = useCallback(() => {
    setFirstId('')
    setSecondId('')
    setResult(null)
    setEmphasis(null)
  }, [setEmphasis])

  const close = useCallback(() => {
    reset()
    setOpen(false)
  }, [reset])

  usePopoverDismissal(open, buttonRef, panelRef, close)

  return (
    <div className="relative">
      <button
        ref={buttonRef}
        type="button"
        id={`tour-btn-${tool.endpoint}`}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className={graphToolTriggerClassName(open, tool.activeTriggerClassName)}
      >
        <Icon name={tool.icon} size={13} />
        {tool.trigger}
      </button>
      {open &&
        createPortal(
          <div
            ref={panelRef}
            role="region"
            aria-label={tool.title}
            style={position}
            className="fixed z-30 w-72 space-y-3 overflow-y-auto rounded-xl border border-earth-sand bg-white p-4 shadow-lg"
          >
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-sm font-semibold text-gray-800">
                <Icon name={tool.icon} size={14} className={tool.iconClassName} />
                {tool.title}
              </h3>
              <button
                type="button"
                onClick={close}
                aria-label="Fermer"
                className="text-gray-400 hover:text-gray-600"
              >
                <Icon name="close" size={15} />
              </button>
            </div>

            <div className="space-y-2">
              <GraphToolSelect
                id={`${tool.endpoint}-first`}
                label="Membre A"
                placeholder={CHOOSE}
                options={people.filter((person) => person.value !== secondId)}
                value={firstId}
                onChange={(value) => selectMember('first', value)}
              />
              <GraphToolSelect
                id={`${tool.endpoint}-second`}
                label="Membre B"
                placeholder={CHOOSE}
                options={people.filter((person) => person.value !== firstId)}
                value={secondId}
                onChange={(value) => selectMember('second', value)}
              />
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                disabled={!canSearch || loading}
                aria-busy={loading || undefined}
                onClick={search}
                className={tool.submitClassName}
              >
                {loading ? 'Calcul…' : 'Calculer'}
              </button>
              {(result ?? firstId ?? secondId) && (
                <Button type="button" variant="secondary" size="sm" onClick={reset}>
                  Réinitialiser
                </Button>
              )}
            </div>

            {result && (
              <div role="status" className="space-y-2">
                {children(result)}
              </div>
            )}
          </div>,
          document.body,
        )}
    </div>
  )
}
