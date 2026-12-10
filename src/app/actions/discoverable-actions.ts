'use server'
import 'server-only'
import { revalidatePath } from 'next/cache'
import { settleViewerWrite, type PageTarget } from '@/app/actions/write-guards'
import type { MemberTarget } from '@/core/use-cases/member-write-access'
import { container } from '@/infrastructure/di/container'
import { succeeded, type FormState } from '@/presentation/forms/form-state'
import {
  MEMBER_MADE_DISCOVERABLE_MESSAGE,
  MEMBER_MADE_UNDISCOVERABLE_MESSAGE,
  TOGGLE_DISCOVERABLE_ERRORS,
} from '@/presentation/messages/discoverable-messages'

/** Bound to its tree, member and target value by the profile page. */
export async function toggleMemberDiscoverableAction(
  target: PageTarget<MemberTarget>,
  discoverable: boolean,
): Promise<FormState> {
  return settleViewerWrite(
    (viewerId) =>
      container.toggleMemberDiscoverable().execute({ ...target, viewerId, discoverable }),
    TOGGLE_DISCOVERABLE_ERRORS,
    () => {
      revalidatePath(`/tree/${target.treeId}/member/${target.memberId}`)
      return succeeded(
        discoverable ? MEMBER_MADE_DISCOVERABLE_MESSAGE : MEMBER_MADE_UNDISCOVERABLE_MESSAGE,
      )
    },
  )
}
