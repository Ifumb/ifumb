import type { MetadataRoute } from 'next'
import {
  SITE_DESCRIPTION,
  SITE_LANGUAGE,
  SITE_NAME,
  SITE_TITLE,
} from '@/presentation/seo/site-identity'
import { APP_ICON_SIZES, SHARE_PALETTE } from '@/presentation/share/share-card-theme'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE_TITLE,
    short_name: SITE_NAME,
    description: SITE_DESCRIPTION,
    lang: SITE_LANGUAGE,
    start_url: '/',
    display: 'standalone',
    background_color: SHARE_PALETTE.paper,
    theme_color: SHARE_PALETTE.brand,
    icons: Object.entries(APP_ICON_SIZES).map(([id, side]) => ({
      src: `/icon/${id}`,
      sizes: `${side}x${side}`,
      type: 'image/png',
    })),
  }
}
