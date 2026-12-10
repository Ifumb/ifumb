export type ToastTone = 'success' | 'error'

export type Toast = { readonly id: number; readonly tone: ToastTone; readonly message: string }

export type ToastState = {
  readonly toasts: readonly Toast[]
  /** The region that shows the toasts: the last one mounted, such as an open modal's. */
  readonly host: string | null
}

/** Beyond this many, the oldest message makes way for the newest. */
export const TOAST_LIMIT = 3

/** How long a success stays on screen, paused while pointed at or focused. */
export const SUCCESS_TOAST_MS = 6_000

/**
 * The toasts of the page, as an external store read through `useSyncExternalStore`.
 * reason: one queue for the whole page and every modal over it, fed from anywhere on the client
 * without threading a context through server components. An error stays until it is closed: it
 * may need reading twice, and it must not vanish before it has been understood (WCAG 2.2.1).
 */
export class ToastStore {
  private state: ToastState = { toasts: [], host: null }
  private readonly hosts: string[] = []
  private readonly listeners = new Set<() => void>()
  private lastId = 0

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  readonly snapshot = (): ToastState => this.state

  show(tone: ToastTone, message: string): void {
    const toast = { id: ++this.lastId, tone, message }
    this.update({ toasts: [...this.state.toasts, toast].slice(-TOAST_LIMIT) })
  }

  dismiss(id: number): void {
    this.update({ toasts: this.state.toasts.filter((toast) => toast.id !== id) })
  }

  /** Registers a region able to show the toasts; the newest one shows them until it leaves. */
  claimHost(id: string): () => void {
    this.hosts.push(id)
    this.update({ host: id })
    return () => {
      this.hosts.splice(this.hosts.indexOf(id), 1)
      this.update({ host: this.hosts.at(-1) ?? null })
    }
  }

  private update(change: Partial<ToastState>): void {
    this.state = { ...this.state, ...change }
    for (const listener of this.listeners) listener()
  }
}

export const toasts = new ToastStore()

export function lifetimeOf(tone: ToastTone): number | null {
  return tone === 'success' ? SUCCESS_TOAST_MS : null
}
