import type { Route } from 'next'
import type { TreeDeletionImpact } from '@/core/use-cases/get-tree-deletion-impact'
import {
  TREE_DELETION_LOSSES,
  TREE_DELETION_MESSAGES,
} from '@/presentation/messages/tree-deletion-messages'

/** The page that confirms a tree's deletion, and the settings page it leads back to. */
export const treeDeletionHref = (treeId: string) => `/tree/${treeId}/delete` as Route
export const treeSettingsHref = (treeId: string) => `/tree/${treeId}/settings` as Route

/** Where the owner lands once the tree is gone, and the query that tells the page so. */
export const TREE_DELETED_PARAM = 'tree'
export const TREE_DELETED_VALUE = 'deleted'
export const DASHBOARD_AFTER_DELETION = `/dashboard?${TREE_DELETED_PARAM}=${TREE_DELETED_VALUE}`

/** Every loss the tree would suffer, counted ones first, those it does not have left out. */
export function deletionLosses(impact: TreeDeletionImpact): string[] {
  const counted = (Object.keys(TREE_DELETION_LOSSES) as (keyof typeof TREE_DELETION_LOSSES)[])
    .filter((kind) => impact[kind] > 0)
    .map((kind) => TREE_DELETION_LOSSES[kind](impact[kind]))
  return [...counted, ...TREE_DELETION_MESSAGES.alwaysLost]
}

/** The confirmation the dashboard shows when it was reached right after a deletion. */
export function treeDeletedNotice(value: string | undefined): string | undefined {
  return value === TREE_DELETED_VALUE ? TREE_DELETION_MESSAGES.deleted : undefined
}
