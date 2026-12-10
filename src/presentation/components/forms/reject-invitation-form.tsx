'use client'

import { useActionState } from 'react'
import { useActionToasts } from '@/presentation/components/feedback/use-action-toasts'
import { Button } from '@/presentation/components/ui/button'
import { INITIAL_FORM_STATE, type FormState } from '@/presentation/forms/form-state'

type RejectInvitationFormProps = Readonly<{ action: (previous: FormState) => Promise<FormState> }>

/** One button: on success the action redirects to the dashboard, so only a refusal ever shows here. */
export function RejectInvitationForm({ action }: RejectInvitationFormProps) {
  const [state, formAction, pending] = useActionState(action, INITIAL_FORM_STATE)
  useActionToasts(state)
  return (
    <form action={formAction} className="space-y-2">
      <Button type="submit" variant="secondary" loading={pending}>
        {pending ? 'Traitement…' : 'Rejeter'}
      </Button>
    </form>
  )
}
