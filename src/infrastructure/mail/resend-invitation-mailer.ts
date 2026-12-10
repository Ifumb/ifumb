import 'server-only'
import type { InvitationMailer, InvitationMessage } from '@/core/use-cases/ports/invitation-mailer'
import { renderInvitationEmail } from '@/infrastructure/mail/invitation-email'
import type { ResendDelivery } from '@/infrastructure/mail/resend-delivery'

const ACCEPT_PAGE_PATH = '/invitations/accept'

export class ResendInvitationMailer implements InvitationMailer {
  constructor(private readonly delivery: ResendDelivery) {}

  async sendInvitation(message: InvitationMessage): Promise<void> {
    const html = renderInvitationEmail({
      inviterName: message.inviterName,
      treeName: message.treeName,
      acceptUrl: this.delivery.link(ACCEPT_PAGE_PATH, { token: message.token }),
    })
    // reason: the invitation is recorded whether or not its email could be delivered.
    await this.delivery.send(
      {
        to: message.to.value,
        subject: `${message.inviterName} vous invite à collaborer sur « ${message.treeName} » — IFUMB`,
        html,
      },
      'Invitation email could not be sent',
    )
  }
}
