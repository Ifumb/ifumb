'use client'

import { useEffect, useRef } from 'react'
import { toasts, type ToastTone } from '@/presentation/feedback/toast-store'
import type { FormState } from '@/presentation/forms/form-state'

const EVERY_TONE: readonly ToastTone[] = ['success', 'error']

/** Only the success: the form shows its own errors, next to the fields they concern. */
export const SUCCESS_ONLY: readonly ToastTone[] = ['success']

/**
 * Turns each answer of a Server Action into a toast, once: a form answered twice the same way
 * announces it twice, and a remount does not repeat it. An answer without a message, such as a
 * success the page itself shows, stays silent.
 */
export function useActionToasts(state: FormState, tones: readonly ToastTone[] = EVERY_TONE) {
  const announced = useRef<FormState | null>(null)
  useEffect(() => {
    if (announced.current === state) return
    announced.current = state
    if (state.status !== 'idle' && state.message && tones.includes(state.status)) {
      toasts.show(state.status, state.message)
    }
  }, [state, tones])
}
