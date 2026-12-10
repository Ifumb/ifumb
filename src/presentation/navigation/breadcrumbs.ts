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

type TreeLink = Readonly<{ name: string; href: `/tree/${string}` }>

/** A tree as a breadcrumb step names and links it. */
export function treeLinkOf(tree: Readonly<{ id: string; name: string }>): TreeLink {
  return { name: tree.name, href: `/tree/${tree.id}` }
}

/**
 * The pages above a page only the tree's collaborators reach — its settings, its journal, a form:
 * their trees, the tree, then any page in between (a member whose photo is changed, for example).
 */
export function collaboratorTrail(tree: TreeLink, ...between: readonly Crumb[]): readonly Crumb[] {
  return [MY_TREES_CRUMB, { label: tree.name, href: tree.href as Route }, ...between]
}
