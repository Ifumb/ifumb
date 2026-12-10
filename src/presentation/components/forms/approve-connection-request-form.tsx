'use client'

import { useActionState } from 'react'
import { useActionToasts } from '@/presentation/components/feedback/use-action-toasts'
import { Button } from '@/presentation/components/ui/button'
import { INITIAL_FORM_STATE, type FormState } from '@/presentation/forms/form-state'

type ApproveConnectionRequestFormProps = Readonly<{
  action: (previous: FormState) => Promise<FormState>
  itemLabel: string
}>

/** Same reasoning as `AcceptSuggestionForm`: on success the row leaves the PENDING list. */
export function ApproveConnectionRequestForm({
  action,
  itemLabel,
}: ApproveConnectionRequestFormProps) {
  const [state, formAction, pending] = useActionState(action, INITIAL_FORM_STATE)
  useActionToasts(state)
  return (
    <form action={formAction} className="space-y-2">
      <Button
        type="submit"
        loading={pending}
        aria-label={`Approuver la connexion avec ${itemLabel}`}
      >
        {pending ? 'Traitement…' : 'Approuver'}
      </Button>
    </form>
  )
}
