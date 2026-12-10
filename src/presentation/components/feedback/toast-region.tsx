'use client'

import { useEffect, useId, useSyncExternalStore, type CSSProperties } from 'react'
import { Icon } from '@/presentation/components/ui/icon'
import {
  lifetimeOf,
  toasts,
  type Toast,
  type ToastState,
  type ToastTone,
} from '@/presentation/feedback/toast-store'

const NO_TOASTS: ToastState = { toasts: [], host: null }

const CLOSE_LABEL = 'Fermer le message'

/** Read by `.toast-timer` in feedback.css. */
const LIFETIME_PROPERTY = '--toast-lifetime'

const GLYPHS: Readonly<Record<ToastTone, string>> = { success: '✓', error: '⚠' }

/**
 * Where the toasts appear. One sits in the page layout and one in every modal: a modal makes the
 * rest of the page inert, so a toast outside it could be neither closed nor announced, and the
 * newest region takes them over. Both live regions stay mounted, even empty, since screen readers
 * only announce changes to a region already present: errors are alerts, successes are statuses.
 */
export function ToastRegion() {
  const id = useId()
  const state = useSyncExternalStore(toasts.subscribe, toasts.snapshot, () => NO_TOASTS)
  useEffect(() => toasts.claimHost(id), [id])
  const shown = state.host === id ? state.toasts : NO_TOASTS.toasts

  return (
    <div className="toast-region">
      <ToastStack role="alert" items={shown.filter(({ tone }) => tone === 'error')} />
      <ToastStack role="status" items={shown.filter(({ tone }) => tone === 'success')} />
    </div>
  )
}

function ToastStack({
  role,
  items,
}: Readonly<{ role: 'alert' | 'status'; items: readonly Toast[] }>) {
  return (
    <div role={role} className="toast-stack">
      {items.map((toast) => (
        <ToastCard key={toast.id} toast={toast} />
      ))}
    </div>
  )
}

/**
 * One toast. A success leaves by itself once its timer, a CSS animation, runs out; the stylesheet
 * pauses that animation while the pointer or the focus is on the toast. An error stays until closed.
 */
function ToastCard({ toast }: Readonly<{ toast: Toast }>) {
  const lifetime = lifetimeOf(toast.tone)
  const dismiss = () => toasts.dismiss(toast.id)
  return (
    <div className={`toast toast-${toast.tone}`}>
      <span aria-hidden="true">{GLYPHS[toast.tone]}</span>
      <p className="toast-message">{toast.message}</p>
      <button
        type="button"
        className="icon-button toast-close"
        aria-label={CLOSE_LABEL}
        onClick={dismiss}
      >
        <Icon name="close" />
      </button>
      {lifetime !== null && (
        <span
          className="toast-timer"
          style={{ [LIFETIME_PROPERTY]: `${lifetime}ms` } as CSSProperties}
          onAnimationEnd={dismiss}
        />
      )}
    </div>
  )
}
