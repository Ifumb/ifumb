'use client'

import { Icon } from '@/presentation/components/ui/icon'
import { toasts } from '@/presentation/feedback/toast-store'
import {
  COPY_UNAVAILABLE_MESSAGE,
  LINK_COPIED_MESSAGE,
} from '@/presentation/messages/graph-messages'

export function CopyTreeLink({ href }: Readonly<{ href: string }>) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(new URL(href, window.location.origin).href)
      toasts.show('success', LINK_COPIED_MESSAGE)
    } catch {
      toasts.show('error', COPY_UNAVAILABLE_MESSAGE)
    }
  }
  return (
    <button
      type="button"
      className="tree-header-action"
      onClick={copy}
      aria-label="Copier le lien public"
    >
      <Icon name="copy" />
      <span>Copier le lien</span>
    </button>
  )
}
