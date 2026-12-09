import { appDisplayHost } from '@/infrastructure/config/app-url'
import { renderShareImage } from '@/infrastructure/share/share-image'
import { SITE_TITLE } from '@/presentation/seo/site-identity'
import { SHARE_CARD_SIZE } from '@/presentation/share/share-card-theme'
import { SiteShareCard } from '@/presentation/share/share-cards'

export const alt = SITE_TITLE
export const size = SHARE_CARD_SIZE
export const contentType = 'image/png'

export default function OpenGraphImage() {
  return renderShareImage(<SiteShareCard host={appDisplayHost()} />, SHARE_CARD_SIZE)
}
