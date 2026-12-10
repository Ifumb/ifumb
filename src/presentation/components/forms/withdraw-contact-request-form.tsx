'use client'

import { useActionState } from 'react'
import { useActionToasts } from '@/presentation/components/feedback/use-action-toasts'
import { Button } from '@/presentation/components/ui/button'
import { INITIAL_FORM_STATE, type FormState } from '@/presentation/forms/form-state'

type WithdrawContactRequestFormProps = Readonly<{
  action: (previous: FormState) => Promise<FormState>
}>

export function WithdrawContactRequestForm({ action }: WithdrawContactRequestFormProps) {
  const [state, formAction, pending] = useActionState(action, INITIAL_FORM_STATE)
  useActionToasts(state)
  return (
    <form action={formAction} className="space-y-2">
      <Button type="submit" variant="secondary" loading={pending}>
        {pending ? 'Retrait…' : 'Retirer'}
      </Button>
    </form>
  )
}
