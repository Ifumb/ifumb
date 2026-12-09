import { renderShareImage } from '@/infrastructure/share/share-image'
import { APPLE_ICON_SIZE } from '@/presentation/share/share-card-theme'
import { AppIcon } from '@/presentation/share/share-cards'

export const size = { width: APPLE_ICON_SIZE, height: APPLE_ICON_SIZE }
export const contentType = 'image/png'

export default function AppleIcon() {
  return renderShareImage(<AppIcon size={APPLE_ICON_SIZE} />, size)
}
