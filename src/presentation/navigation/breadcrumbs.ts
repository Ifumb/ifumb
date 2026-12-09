import type { Route } from 'next'

/** One step of a breadcrumb trail: a page above the current one. */
export type Crumb = { readonly label: string; readonly href: Route }

export const MY_TREES_CRUMB = { label: 'Mes arbres', href: '/dashboard' } as const satisfies Crumb
export const EXPLORE_CRUMB = { label: 'Explorer', href: '/explore' } as const satisfies Crumb

type TreePlace = Readonly<{ id: string; name: string; inViewerTrees: boolean }>

/**
 * Where a tree sits in the site, whatever page the visitor came from: under "Mes arbres" when they
 * own it or were invited to it, under "Explorer" when they read it only because it is public.
 * reason: the place, not the visit history — a shared link, a reload or a search result lands on
 * the same trail, and the URL needs no parameter saying where the visitor came from.
 */
export function treeSection({ inViewerTrees }: Pick<TreePlace, 'inViewerTrees'>): Crumb {
  return inViewerTrees ? MY_TREES_CRUMB : EXPLORE_CRUMB
}

/** The pages above a page of the tree: its section, then the tree itself. */
export function treeTrail(tree: TreePlace): readonly Crumb[] {
  return [treeSection(tree), { label: tree.name, href: `/tree/${tree.id}` as Route }]
}
