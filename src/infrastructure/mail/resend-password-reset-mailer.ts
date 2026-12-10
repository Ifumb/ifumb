import 'server-only'
import type {
  PasswordResetMailer,
  PasswordResetMessage,
} from '@/core/use-cases/ports/password-reset-mailer'
import { renderPasswordResetEmail } from '@/infrastructure/mail/password-reset-email'
import type { ResendDelivery } from '@/infrastructure/mail/resend-delivery'

const RESET_PAGE_PATH = '/reset-password'
const SUBJECT = 'Réinitialisation de votre mot de passe IFUMB'

export class ResendPasswordResetMailer implements PasswordResetMailer {
  constructor(private readonly delivery: ResendDelivery) {}

  async sendResetLink({ to, token }: PasswordResetMessage): Promise<void> {
    // reason: logged rather than thrown, as in the legacy API. A delivery failure surfacing to the
    // caller would tell registered addresses apart from unknown ones (account enumeration).
    await this.delivery.send(
      {
        to: to.value,
        subject: SUBJECT,
        html: renderPasswordResetEmail(this.delivery.link(RESET_PAGE_PATH, { token })),
      },
      'Password reset email could not be sent',
    )
  }
}
