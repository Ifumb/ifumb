'use client'

import { useActionState } from 'react'
import { useActionToasts } from '@/presentation/components/feedback/use-action-toasts'
import { Button } from '@/presentation/components/ui/button'
import { INITIAL_FORM_STATE, type FormState } from '@/presentation/forms/form-state'

type AcceptInvitationFormProps = Readonly<{ action: (previous: FormState) => Promise<FormState> }>

/** One button: on success the action redirects to the tree, so only a refusal ever shows here. */
export function AcceptInvitationForm({ action }: AcceptInvitationFormProps) {
  const [state, formAction, pending] = useActionState(action, INITIAL_FORM_STATE)
  useActionToasts(state)
  return (
    <form action={formAction} className="space-y-2">
      <Button type="submit" loading={pending}>
        {pending ? 'Traitement…' : 'Accepter'}
      </Button>
    </form>
  )
}
