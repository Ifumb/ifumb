import { renderShareImage } from '@/infrastructure/share/share-image'
import { APP_ICON_SIZES, type AppIconId } from '@/presentation/share/share-card-theme'
import { AppIcon } from '@/presentation/share/share-cards'

export const contentType = 'image/png'

export function generateImageMetadata() {
  return Object.entries(APP_ICON_SIZES).map(([id, side]) => ({
    id,
    contentType,
    size: { width: side, height: side },
  }))
}

type IconProps = Readonly<{ id: Promise<string> }>

export default async function Icon({ id }: IconProps) {
  const side = APP_ICON_SIZES[(await id) as AppIconId]
  return renderShareImage(<AppIcon size={side} />, { width: side, height: side })
}
