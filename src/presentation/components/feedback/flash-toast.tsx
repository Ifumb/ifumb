'use client'

import { useEffect, useRef } from 'react'
import { toasts, type ToastTone } from '@/presentation/feedback/toast-store'

type FlashToastProps = Readonly<{ message: string | null | undefined; tone?: ToastTone }>

/**
 * A toast for an outcome a redirect carried in the URL, such as a reviewed proposal that left its
 * list: the page names it, and it is shown once per message, not again on each refresh.
 */
export function FlashToast({ message, tone = 'success' }: FlashToastProps) {
  const shown = useRef<string | null>(null)
  useEffect(() => {
    if (!message || shown.current === message) return
    shown.current = message
    toasts.show(tone, message)
  }, [message, tone])
  return null
}
