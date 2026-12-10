'use client'

import { useActionState } from 'react'
import { useActionToasts } from '@/presentation/components/feedback/use-action-toasts'
import { Button } from '@/presentation/components/ui/button'
import { INITIAL_FORM_STATE, type FormState } from '@/presentation/forms/form-state'

type AcceptSuggestionFormProps = Readonly<{
  action: (previous: FormState) => Promise<FormState>
  itemLabel: string
}>

/** One button: on success the action redirects — this row leaves the NEW list that same request,
 * so only a refusal of the action itself is ever shown here (mirrors `ApproveChangeForm`). */
export function AcceptSuggestionForm({ action, itemLabel }: AcceptSuggestionFormProps) {
  const [state, formAction, pending] = useActionState(action, INITIAL_FORM_STATE)
  useActionToasts(state)
  return (
    <form action={formAction} className="space-y-2">
      <Button
        type="submit"
        loading={pending}
        aria-label={`Accepter la correspondance avec ${itemLabel}`}
      >
        {pending ? 'Traitement…' : 'Accepter'}
      </Button>
    </form>
  )
}
