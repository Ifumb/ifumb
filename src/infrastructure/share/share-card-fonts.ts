import 'server-only'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { SHARE_FONT_DIRECTORY } from '@/infrastructure/share/share-font-files'

/** The only family given to the renderer, so every text of an image uses it. */
const SHARE_FONT_FAMILY = 'Source Serif 4'

type FontWeight = 400 | 600
type FontStyle = 'normal' | 'italic'

export type ShareCardFont = {
  readonly name: string
  readonly data: ArrayBuffer
  readonly weight: FontWeight
  readonly style: FontStyle
}

const FACES: readonly { readonly weight: FontWeight; readonly style: FontStyle }[] = [
  { weight: 400, style: 'normal' },
  { weight: 400, style: 'italic' },
  { weight: 600, style: 'normal' },
]

let loading: Promise<readonly ShareCardFont[]> | null = null

/** Source Serif 4 (SIL OFL 1.1), the serif closest to the landing's Georgia; read once. */
export function shareCardFonts(): Promise<readonly ShareCardFont[]> {
  loading ??= Promise.all(FACES.map(loadFace))
  return loading
}

async function loadFace({ weight, style }: (typeof FACES)[number]): Promise<ShareCardFont> {
  const file = `source-serif-4-latin-${weight}-${style}.woff`
  const buffer = await readFile(join(process.cwd(), SHARE_FONT_DIRECTORY, file))
  const data = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength)
  return { name: SHARE_FONT_FAMILY, data, weight, style }
}
