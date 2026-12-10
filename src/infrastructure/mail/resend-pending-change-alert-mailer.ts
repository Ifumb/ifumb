import 'server-only'
import type {
  PendingChangeAlertMailer,
  PendingChangeAlertMessage,
} from '@/core/use-cases/ports/pending-change-alert-mailer'
import { renderPendingChangeAlertEmail } from '@/infrastructure/mail/pending-change-alert-email'
import type { ResendDelivery } from '@/infrastructure/mail/resend-delivery'

export class ResendPendingChangeAlertMailer implements PendingChangeAlertMailer {
  constructor(private readonly delivery: ResendDelivery) {}

  async sendAlert(message: PendingChangeAlertMessage): Promise<void> {
    const html = renderPendingChangeAlertEmail({
      ownerName: message.ownerName,
      editorName: message.editorName,
      treeName: message.treeName,
      pendingCount: message.pendingCount,
      reviewUrl: this.delivery.link(`/tree/${message.treeId}`),
    })
    // reason: a proposal is recorded whether or not the owner's alert email could be delivered.
    await this.delivery.send(
      {
        to: message.to.value,
        subject: `[IFUMB] ${message.pendingCount} modification(s) en attente sur "${message.treeName}"`,
        html,
      },
      'Pending change alert email could not be sent',
    )
  }
}
