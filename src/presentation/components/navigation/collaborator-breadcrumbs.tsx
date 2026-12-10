import { Breadcrumbs } from '@/presentation/components/navigation/breadcrumbs'
import { collaboratorTrail, type Crumb } from '@/presentation/navigation/breadcrumbs'

type CollaboratorBreadcrumbsProps = Readonly<{
  tree: Parameters<typeof collaboratorTrail>[0]
  /** Pages between the tree and this one, such as the member a form edits. */
  between?: readonly Crumb[]
  current: string
}>

/** The breadcrumb of a page only the tree's collaborators reach, under « Mes arbres ». */
export function CollaboratorBreadcrumbs({
  tree,
  between = [],
  current,
}: CollaboratorBreadcrumbsProps) {
  return <Breadcrumbs trail={collaboratorTrail(tree, ...between)} current={current} />
}
