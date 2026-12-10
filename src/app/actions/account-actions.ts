'use server'
import 'server-only'
import { requireCurrentUser } from '@/infrastructure/auth/current-user'
import { container } from '@/infrastructure/di/container'
import {
  CHANGE_PASSWORD_ERRORS,
  PASSWORD_CHANGED_MESSAGE,
  TOO_MANY_ATTEMPTS_MESSAGE,
} from '@/presentation/messages/auth-messages'
import {
  failed,
  failedAt,
  entriesOf,
  readEntries,
  succeeded,
  type FormState,
} from '@/presentation/forms/form-state'
import { changePasswordSchema } from '@/presentation/schemas/change-password-schema'

const CHANGE_PASSWORD_FORM = {
  schema: changePasswordSchema,
  entries: entriesOf(changePasswordSchema),
  echoed: [],
}

export async function changePasswordAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const currentUser = await requireCurrentUser()

  const parsed = readEntries(formData, CHANGE_PASSWORD_FORM)
  if (!parsed.ok) return parsed.state

  const allowed = await container.allowsAttempt([
    { policy: 'passwordChangeByUser', subject: currentUser.id },
  ])
  if (!allowed) return failed(TOO_MANY_ATTEMPTS_MESSAGE)

  const result = await container.changePassword().execute({
    userId: currentUser.id,
    currentPassword: parsed.data.currentPassword,
    newPassword: parsed.data.newPassword,
  })
  if (!result.ok) return failedAt(CHANGE_PASSWORD_ERRORS[result.error.kind])

  return succeeded(PASSWORD_CHANGED_MESSAGE)
}
