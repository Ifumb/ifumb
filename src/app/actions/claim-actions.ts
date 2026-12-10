'use server'
import 'server-only'
import { revalidatePath } from 'next/cache'
import { settleButtonWrite, type PageTarget } from '@/app/actions/write-guards'
import type { MemberTarget } from '@/core/use-cases/member-write-access'
import { container } from '@/infrastructure/di/container'
import { succeeded, type FormState } from '@/presentation/forms/form-state'
import { CLAIM_ERRORS } from '@/presentation/messages/claim-messages'

/**
 * Bound to its tree and member by the profile page. On success the page revalidates and shows the
 * member as claimed instead of the button, so no confirmation message is returned here.
 */
export async function claimMemberAction(target: PageTarget<MemberTarget>): Promise<FormState> {
  return settleButtonWrite(
    (viewerId) => container.claimMember().execute({ ...target, viewerId }),
    CLAIM_ERRORS,
    () => {
      revalidatePath(`/tree/${target.treeId}/member/${target.memberId}`)
      return succeeded('')
    },
  )
}
