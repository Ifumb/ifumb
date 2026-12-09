import 'server-only'
import { ImageResponse } from 'next/og'
import type { ReactElement } from 'react'
import { shareCardFonts } from '@/infrastructure/share/share-card-fonts'

type ImageSize = { readonly width: number; readonly height: number }

/** Renders a share card or an icon to PNG with the site's serif. */
export async function renderShareImage(element: ReactElement, size: ImageSize) {
  const fonts = await shareCardFonts()
  return new ImageResponse(element, { ...size, fonts: [...fonts] })
}
