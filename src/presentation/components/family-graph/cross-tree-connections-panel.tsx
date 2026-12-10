'use client'

import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { graphToolTriggerClassName } from '@/presentation/components/family-graph/graph-tool-trigger'
import {
  floatingPanelPosition,
  UNMEASURED_PANEL_POSITION,
} from '@/presentation/components/family-graph/floating-panel-position'
import { usePopoverDismissal } from '@/presentation/components/family-graph/use-popover-dismissal'
import { Icon } from '@/presentation/components/ui/icon'
import type { CrossTreeLinkItemViewModel } from '@/presentation/mappers/cross-tree-link-view-models'
import type { SuggestionItemViewModel } from '@/presentation/mappers/suggestion-view-models'
import { toasts } from '@/presentation/feedback/toast-store'
import {
  COMPUTATION_FAILED_MESSAGE,
  UNEXPECTED_ERROR_MESSAGE,
} from '@/presentation/messages/common-messages'

type ConnectionsResponse = {
  readonly suggestions: readonly SuggestionItemViewModel[]
  readonly links: readonly CrossTreeLinkItemViewModel[]
}

type CrossTreeConnectionsPanelProps = Readonly<{ treeId: string }>

/**
 * The legacy "Connexions" panel (module: graph tools parity): a floating popover, brand-coloured
 * like Chemin — see `pair-tool-panel.tsx`; a failure is told by an error toast. Unlike those two, this one writes (compute,
 * accept, reject), so it only renders for a viewer who can contribute to the tree (`GraphToolsView`
 * decides that, not this component).
 */
export function CrossTreeConnectionsPanel({ treeId }: CrossTreeConnectionsPanelProps) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [computed, setComputed] = useState(false)
  const [suggestions, setSuggestions] = useState<readonly SuggestionItemViewModel[]>([])
  const [links, setLinks] = useState<readonly CrossTreeLinkItemViewModel[]>([])
  const [dismissed, setDismissed] = useState<ReadonlySet<string>>(new Set())
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const [position, setPosition] = useState(UNMEASURED_PANEL_POSITION)

  useLayoutEffect(() => {
    if (!open || !buttonRef.current) return
    setPosition(floatingPanelPosition(buttonRef.current.getBoundingClientRect()))
  }, [open])

  async function loadConnections() {
    const response = await fetch(`/api/tree/${treeId}/graph/connections`)
    if (!response.ok) return
    const body = (await response.json()) as ConnectionsResponse
    setSuggestions(body.suggestions)
    setLinks(body.links)
  }

  function toggle() {
    const opening = !open
    setOpen(opening)
    if (opening) void loadConnections()
  }

  async function compute() {
    setLoading(true)
    try {
      const response = await fetch(`/api/tree/${treeId}/graph/connections/compute`, {
        method: 'POST',
      })
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      await loadConnections()
      setComputed(true)
    } catch {
      toasts.show('error', COMPUTATION_FAILED_MESSAGE)
    } finally {
      setLoading(false)
    }
  }

  async function resolve(id: string, decision: 'accept' | 'reject') {
    setActionLoading(id)
    try {
      const response = await fetch(`/api/tree/${treeId}/graph/connections/${id}/${decision}`, {
        method: 'POST',
      })
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      setDismissed((prev) => new Set([...prev, id]))
    } catch {
      toasts.show('error', UNEXPECTED_ERROR_MESSAGE)
    } finally {
      setActionLoading(null)
    }
  }

  const close = useCallback(() => {
    setOpen(false)
    setComputed(false)
    setSuggestions([])
    setDismissed(new Set())
  }, [])

  usePopoverDismissal(open, buttonRef, panelRef, close)

  const visible = suggestions.filter((suggestion) => !dismissed.has(suggestion.id))

  return (
    <div className="relative">
      <button
        ref={buttonRef}
        type="button"
        id="tour-btn-connections"
        aria-expanded={open}
        onClick={toggle}
        className={graphToolTriggerClassName(open)}
      >
        <Icon name="network" size={13} />
        Connexions
      </button>
      {open &&
        createPortal(
          <div
            ref={panelRef}
            role="region"
            aria-label="Connexions inter-arbres"
            style={position}
            className="fixed z-30 w-80 space-y-3 overflow-y-auto rounded-xl border border-earth-sand bg-white p-4 shadow-lg"
          >
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-sm font-semibold text-gray-800">
                <Icon name="network" size={14} className="text-brand" />
                Connexions inter-arbres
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

            <button
              type="button"
              disabled={loading}
              onClick={compute}
              className="w-full rounded-lg bg-brand px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? 'Recherche…' : 'Chercher des connexions'}
            </button>

            {links.length > 0 && (
              <div className="space-y-1.5">
                <p className="flex items-center gap-1 text-[10px] font-semibold tracking-wide text-gray-600 uppercase">
                  <Icon name="link" size={10} />
                  Liens établis
                </p>
                <ul aria-label="Liens établis" className="space-y-1.5">
                  {links.map((link) => (
                    <li
                      key={link.id}
                      className="rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-xs text-gray-700"
                    >
                      <span className="font-medium text-green-700">{link.ownMemberName}</span>
                      <span className="mx-1 text-gray-600">↔</span>
                      <span className="font-medium">{link.linkedMemberName}</span>
                      <div className="truncate text-[10px] text-gray-600">
                        {link.linkedTreeName}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {computed && !loading && (
              <div>
                {visible.length === 0 ? (
                  <p className="py-2 text-center text-xs text-gray-500 italic">
                    Aucune correspondance trouvée.
                  </p>
                ) : (
                  <ul aria-label="Suggestions de connexion" className="space-y-2">
                    {visible.map((suggestion) => (
                      <SuggestionCard
                        key={suggestion.id}
                        suggestion={suggestion}
                        busy={actionLoading === suggestion.id}
                        onAccept={() => resolve(suggestion.id, 'accept')}
                        onReject={() => resolve(suggestion.id, 'reject')}
                      />
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>,
          document.body,
        )}
    </div>
  )
}

type SuggestionCardProps = Readonly<{
  suggestion: SuggestionItemViewModel
  busy: boolean
  onAccept: () => void
  onReject: () => void
}>

function SuggestionCard({ suggestion, busy, onAccept, onReject }: SuggestionCardProps) {
  return (
    <li className="space-y-2 rounded-lg bg-earth-ivory p-2.5">
      <div className="flex items-center justify-between gap-1">
        <span className="rounded-full bg-gray-100 px-1.5 py-0.5 text-[10px] font-medium text-gray-600">
          {suggestion.confidenceLabel}
        </span>
        <span className="truncate text-[10px] text-gray-600">{suggestion.targetTreeName}</span>
      </div>
      <p className="text-xs text-gray-700">
        <span className="font-medium text-gray-800">{suggestion.memberName}</span>
        <span className="mx-1 text-gray-600">↔</span>
        <span className="font-medium text-gray-800">{suggestion.targetMemberName}</span>
      </p>
      <div className="flex gap-1.5">
        <button
          type="button"
          disabled={busy}
          onClick={onAccept}
          className="flex-1 rounded bg-green-700 px-2 py-1 text-[10px] text-white transition-colors hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy ? '…' : 'Accepter'}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={onReject}
          className="flex-1 rounded bg-gray-100 px-2 py-1 text-[10px] text-gray-600 transition-colors hover:bg-gray-200 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy ? '…' : 'Rejeter'}
        </button>
      </div>
    </li>
  )
}
