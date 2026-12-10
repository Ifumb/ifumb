import type { UpdateDeathDirectiveError } from '@/core/use-cases/update-death-directive'
import { SESSION_EXPIRED_MESSAGE } from '@/presentation/messages/common-messages'

export const DEATH_DIRECTIVE_SAVED_MESSAGE = 'Vos souhaits ont été enregistrés.'

export const DEATH_DIRECTIVE_ERRORS: Readonly<Record<UpdateDeathDirectiveError['kind'], string>> = {
  USER_NOT_FOUND: SESSION_EXPIRED_MESSAGE,
  DIRECTIVE_TOO_LONG: 'Ce texte est trop long.',
}
