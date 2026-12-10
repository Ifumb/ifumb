'use client'

import { useActionState } from 'react'
import { useActionToasts } from '@/presentation/components/feedback/use-action-toasts'
import { Button } from '@/presentation/components/ui/button'
import { INITIAL_FORM_STATE, type FormState } from '@/presentation/forms/form-state'

type DiscoverableToggleFormProps = Readonly<{
  action: (previous: FormState) => Promise<FormState>
  discoverable: boolean
}>

/**
 * One button toggling `discoverable`: its label changes on the next render, and a toast confirms
 * the change or explains its refusal.
 */
export function DiscoverableToggleForm({ action, discoverable }: DiscoverableToggleFormProps) {
  const [state, formAction, pending] = useActionState(action, INITIAL_FORM_STATE)
  useActionToasts(state)
  return (
    <form action={formAction} className="space-y-2">
      <Button type="submit" variant="secondary" loading={pending}>
        {pending
          ? 'Enregistrement…'
          : discoverable
            ? 'Retirer de la recherche'
            : 'Rendre découvrable'}
      </Button>
    </form>
  )
}
