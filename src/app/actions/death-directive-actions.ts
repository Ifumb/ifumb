'use server'
import 'server-only'
import { requireCurrentUser } from '@/infrastructure/auth/current-user'
import { container } from '@/infrastructure/di/container'
import {
  entriesOf,
  failed,
  readEntries,
  succeeded,
  type FormState,
} from '@/presentation/forms/form-state'
import {
  DEATH_DIRECTIVE_ERRORS,
  DEATH_DIRECTIVE_SAVED_MESSAGE,
} from '@/presentation/messages/death-directive-messages'
import { deathDirectiveSchema } from '@/presentation/schemas/death-directive-schema'

const DEATH_DIRECTIVE_FORM = {
  schema: deathDirectiveSchema,
  entries: entriesOf(deathDirectiveSchema),
}

export async function updateDeathDirectiveAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const currentUser = await requireCurrentUser()
  const parsed = readEntries(formData, DEATH_DIRECTIVE_FORM)
  if (!parsed.ok) return parsed.state

  const result = await container.updateDeathDirective().execute({
    userId: currentUser.id,
    directive: parsed.data.directive,
  })
  if (!result.ok) return failed(DEATH_DIRECTIVE_ERRORS[result.error.kind], parsed.values)

  return succeeded(DEATH_DIRECTIVE_SAVED_MESSAGE)
}
