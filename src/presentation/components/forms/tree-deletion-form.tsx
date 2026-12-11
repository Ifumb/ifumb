'use client'

import type { Route } from 'next'
import { useActionState, useState } from 'react'
import { ConsentCheckbox } from '@/presentation/components/forms/consent-checkbox'
import { FormErrorSummary } from '@/presentation/components/forms/form-error-summary'
import { TextField } from '@/presentation/components/forms/text-field'
import { Button } from '@/presentation/components/ui/button'
import { ButtonLink } from '@/presentation/components/ui/button-link'
import type { FormAction } from '@/presentation/forms/form-action'
import { INITIAL_FORM_STATE, type FormState } from '@/presentation/forms/form-state'
import {
  deletionReady,
  TREE_DELETION_ACKNOWLEDGE_FIELD,
  TREE_DELETION_CONFIRMATION_FIELD,
} from '@/presentation/forms/tree-deletion-form'
import { TREE_DELETION_MESSAGES } from '@/presentation/messages/tree-deletion-messages'

type TreeDeletionFormProps = Readonly<{
  action: FormAction
  treeName: string
  /** Where cancelling leads, changing nothing. */
  cancelHref: Route
}>

const FIELDS = [
  { name: TREE_DELETION_ACKNOWLEDGE_FIELD, label: TREE_DELETION_MESSAGES.acknowledge },
  { name: TREE_DELETION_CONFIRMATION_FIELD, label: TREE_DELETION_MESSAGES.confirmTitle },
]

const LOCKED_HINT_ID = 'tree-deletion-locked-hint'

/**
 * The last step before a tree is deleted: the owner ticks that they understood and types the
 * tree's name; the button stays locked until both are done. The server checks both again.
 */
export function TreeDeletionForm({ action, treeName, cancelHref }: TreeDeletionFormProps) {
  const [{ state, attempt }, formAction, pending] = useActionState(
    async (previous: Attempt, formData: FormData): Promise<Attempt> => ({
      state: await action(previous.state, formData),
      attempt: previous.attempt + 1,
    }),
    FIRST_ATTEMPT,
  )
  return (
    <form action={formAction} noValidate className="space-y-5">
      <FormErrorSummary state={state} fields={FIELDS} />
      {/* reason: keyed by attempt, so each refusal starts the confirmation over, unticked. */}
      <ConfirmationSteps key={attempt} {...{ state, treeName, pending, cancelHref }} />
    </form>
  )
}

/** The server's last answer, and how many times the form was sent. */
type Attempt = { readonly state: FormState; readonly attempt: number }

const FIRST_ATTEMPT: Attempt = { state: INITIAL_FORM_STATE, attempt: 0 }

type ConfirmationStepsProps = Readonly<{
  state: FormState
  treeName: string
  pending: boolean
  cancelHref: Route
}>

function ConfirmationSteps({ state, treeName, pending, cancelHref }: ConfirmationStepsProps) {
  const typedBefore = state.values?.[TREE_DELETION_CONFIRMATION_FIELD] ?? ''
  const [acknowledged, setAcknowledged] = useState(false)
  const [typed, setTyped] = useState(typedBefore)
  const ready = deletionReady(acknowledged, typed, treeName)
  const errorOf = (name: string) => state.fieldErrors?.[name]?.[0]
  return (
    <>
      <ConsentCheckbox
        name={TREE_DELETION_ACKNOWLEDGE_FIELD}
        label={TREE_DELETION_MESSAGES.acknowledge}
        error={errorOf(TREE_DELETION_ACKNOWLEDGE_FIELD)}
        onChange={(event) => setAcknowledged(event.target.checked)}
      />
      <TextField
        name={TREE_DELETION_CONFIRMATION_FIELD}
        label={TREE_DELETION_MESSAGES.confirmation(treeName)}
        autoComplete="off"
        defaultValue={typedBefore}
        error={errorOf(TREE_DELETION_CONFIRMATION_FIELD)}
        onChange={(event) => setTyped(event.target.value)}
      />
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-3">
          <ButtonLink href={cancelHref} variant="secondary">
            {TREE_DELETION_MESSAGES.cancel}
          </ButtonLink>
          <Button
            type="submit"
            loading={pending}
            disabled={!ready}
            aria-describedby={ready ? undefined : LOCKED_HINT_ID}
          >
            {pending ? TREE_DELETION_MESSAGES.pending : TREE_DELETION_MESSAGES.submit}
          </Button>
        </div>
        {!ready && (
          <p id={LOCKED_HINT_ID} className="text-sm text-muted-foreground">
            {TREE_DELETION_MESSAGES.lockedHint}
          </p>
        )}
      </div>
    </>
  )
}
