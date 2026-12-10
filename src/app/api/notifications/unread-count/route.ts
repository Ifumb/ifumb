import 'server-only'
import { viewerWithin } from '@/app/api/api-guards'
import { fresh } from '@/app/api/api-responses'
import { container } from '@/infrastructure/di/container'

/**
 * Polled client-side every ~15s (module 2.7, real-time chosen over ADR 0004's default): the
 * unread badge, not the full list — cheap, and safe under whichever hosting target the cutover
 * picks, since it holds no connection open.
 */
export async function GET() {
  const viewer = await viewerWithin('notificationPollByUser')
  if (!viewer.ok) return viewer.response

  const unreadCount = await container.getUnreadNotificationCount().execute(viewer.id)
  return fresh({ unreadCount })
}
