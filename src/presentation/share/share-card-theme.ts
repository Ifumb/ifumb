/**
 * Colours and sizes of the generated images (share cards, icons).
 * reason: the image renderer cannot read CSS variables, so these repeat the landing palette of
 * `src/app/globals.css` (`--color-landing-*`, `--color-brand`, `--color-accent`,
 * `--color-earth-sand`); a change there must be carried over here.
 */
export const SHARE_PALETTE = {
  paper: '#fcfaf6',
  ink: '#263d32',
  muted: '#62685f',
  brand: '#c1440e',
  accent: '#d4a017',
  sand: '#d6c9a8',
} as const

/** The size Open Graph and X recommend for a large preview card. */
export const SHARE_CARD_SIZE = { width: 1200, height: 630 } as const

/** Icon sizes: browser tab, then the two sizes an installed web app needs. */
export const APP_ICON_SIZES = { small: 32, medium: 192, large: 512 } as const
export const APPLE_ICON_SIZE = 180

export type AppIconId = keyof typeof APP_ICON_SIZES
