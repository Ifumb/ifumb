'use server'
import 'server-only'
import { revalidatePath } from 'next/cache'
import { settleViewerWrite, type PageTarget } from '@/app/actions/write-guards'
import type { VisibilityMask } from '@/core/entities/member'
import type { MemberTarget } from '@/core/use-cases/member-write-access'
import { container } from '@/infrastructure/di/container'
import { succeeded, type FormState } from '@/presentation/forms/form-state'
import {
  MEMBER_MASKED_MESSAGE,
  MEMBER_UNMASKED_MESSAGE,
  SET_VISIBILITY_MASK_ERRORS,
} from '@/presentation/messages/visibility-mask-messages'

/** Bound to its tree, member and target mask by the profile page. */
export async function setMemberVisibilityMaskAction(
  target: PageTarget<MemberTarget>,
  mask: VisibilityMask,
): Promise<FormState> {
  return settleViewerWrite(
    (viewerId) => container.setMemberVisibilityMask().execute({ ...target, viewerId, mask }),
    SET_VISIBILITY_MASK_ERRORS,
    () => {
      revalidatePath(`/tree/${target.treeId}/member/${target.memberId}`)
      return succeeded(mask === 'MASKED' ? MEMBER_MASKED_MESSAGE : MEMBER_UNMASKED_MESSAGE)
    },
  )
}
