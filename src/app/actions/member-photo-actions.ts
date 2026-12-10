'use server'
import 'server-only'
import { refresh } from 'next/cache'
import { settleWrite, withinWriteBudget, type PageTarget } from '@/app/actions/write-guards'
import type { MemberTarget } from '@/core/use-cases/member-write-access'
import { requireCurrentUser } from '@/infrastructure/auth/current-user'
import { container } from '@/infrastructure/di/container'
import {
  failed,
  succeeded,
  validationFailed,
  type FormState,
} from '@/presentation/forms/form-state'
import { TOO_MANY_WRITES_MESSAGE } from '@/presentation/messages/common-messages'
import { MEMBER_WRITE_ERRORS } from '@/presentation/messages/member-messages'
import {
  CHANGE_MEMBER_PHOTO_ERRORS,
  NO_PHOTO_MESSAGE,
  PHOTO_REMOVED_MESSAGE,
  PHOTO_SAVED_MESSAGE,
  TOO_MANY_PHOTOS_MESSAGE,
} from '@/presentation/messages/member-photo-messages'
import {
  memberPhotoFileSchema,
  memberPhotoIntentSchema,
} from '@/presentation/schemas/member-photo-schema'

/** Bound to its member by the photo page; the right to edit it is checked by the use cases. */
export async function memberPhotoAction(
  target: PageTarget<MemberTarget>,
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const currentUser = await requireCurrentUser()
  const viewed = { ...target, viewerId: currentUser.id }
  return memberPhotoIntentSchema.parse(formData.get('intent')) === 'remove'
    ? removePhoto(viewed)
    : savePhoto(viewed, formData.get('photo'))
}

async function savePhoto(
  target: MemberTarget,
  entry: FormDataEntryValue | null,
): Promise<FormState> {
  const parsed = memberPhotoFileSchema.safeParse(entry)
  if (!parsed.success) return validationFailed(parsed.error)
  const budgets = [{ policy: 'photoUploadByUser', subject: target.viewerId }] as const
  if (!(await container.allowsAttempt(budgets))) return failed(TOO_MANY_PHOTOS_MESSAGE)
  if (!(await withinWriteBudget(target.viewerId))) return failed(TOO_MANY_WRITES_MESSAGE)

  const photo = new Uint8Array(await parsed.data.arrayBuffer())
  return settleWrite(
    () => container.changeMemberPhoto().execute({ ...target, photo }),
    CHANGE_MEMBER_PHOTO_ERRORS,
    () => refreshed(PHOTO_SAVED_MESSAGE),
  )
}

async function removePhoto(target: MemberTarget): Promise<FormState> {
  if (!(await withinWriteBudget(target.viewerId))) return failed(TOO_MANY_WRITES_MESSAGE)

  return settleWrite(
    () => container.removeMemberPhoto().execute(target),
    MEMBER_WRITE_ERRORS,
    ({ changed }) => (changed ? refreshed(PHOTO_REMOVED_MESSAGE) : succeeded(NO_PHOTO_MESSAGE)),
  )
}

function refreshed(message: string): FormState {
  // reason: lectures non cachées ; conserver la modale et son annonce après la mutation.
  refresh()
  return succeeded(message)
}
