import type { PublicTreeSummary } from '@/core/use-cases/explore-views'
import { toPublicTreeCard } from '@/presentation/mappers/explore-view-models'

/** Longest tree name shown whole on a card; longer names are cut with an ellipsis. */
export const MAX_SHARE_TITLE_LENGTH = 60
const ELLIPSIS = '…'
const CULTURE_SEPARATOR = ' · '

export type TreeShareCardViewModel = {
  readonly name: string
  readonly byline: string
  readonly cultures: string | null
}

/** What the share card of a public tree shows: never a member's name or photo. */
export function toTreeShareCardViewModel(tree: PublicTreeSummary): TreeShareCardViewModel {
  const card = toPublicTreeCard(tree)
  return {
    name: shortened(card.name),
    byline: card.byline,
    cultures: card.tags.length > 0 ? card.tags.join(CULTURE_SEPARATOR) : null,
  }
}

function shortened(text: string): string {
  if (text.length <= MAX_SHARE_TITLE_LENGTH) return text
  return `${text.slice(0, MAX_SHARE_TITLE_LENGTH - ELLIPSIS.length).trimEnd()}${ELLIPSIS}`
}
