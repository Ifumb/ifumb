import { appDisplayHost } from '@/infrastructure/config/app-url'
import { container } from '@/infrastructure/di/container'
import { renderShareImage } from '@/infrastructure/share/share-image'
import { SHARE_CARD_SIZE } from '@/presentation/share/share-card-theme'
import { SiteShareCard, TreeShareCard } from '@/presentation/share/share-cards'
import { toTreeShareCardViewModel } from '@/presentation/share/tree-share-card'

export const alt = 'Carte de partage d’un arbre généalogique sur IFUMB'
export const size = SHARE_CARD_SIZE
export const contentType = 'image/png'

type TreeOpenGraphImageProps = Readonly<{ params: Promise<{ id: string }> }>

/** A private, archived or unknown tree gets the site card, which names nothing. */
export default async function TreeOpenGraphImage({ params }: TreeOpenGraphImageProps) {
  const tree = await container.getPublicTreeSummary().execute((await params).id)
  const host = appDisplayHost()
  const card = tree ? (
    <TreeShareCard tree={toTreeShareCardViewModel(tree)} host={host} />
  ) : (
    <SiteShareCard host={host} />
  )
  return renderShareImage(card, SHARE_CARD_SIZE)
}
