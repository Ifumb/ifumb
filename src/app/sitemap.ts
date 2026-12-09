import type { MetadataRoute } from 'next'
import { connection } from 'next/server'
import type { IndexablePublicTree } from '@/core/use-cases/explore-views'
import { appBaseUrl } from '@/infrastructure/config/app-url'
import { container } from '@/infrastructure/di/container'

/**
 * The home page, the public tree listing, then every public tree and its unmasked members.
 * reason: `/login` and `/register` stay indexable but are left out — they answer no search.
 */
const ENTRY_PATHS = ['/', '/explore'] as const

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Read at request time: the build has no database, and public trees change between deploys.
  await connection()
  const trees = await container.listIndexablePublicTrees().execute()
  return [...ENTRY_PATHS.map((path) => entry(path)), ...trees.flatMap((tree) => treeEntries(tree))]
}

function treeEntries(tree: IndexablePublicTree): MetadataRoute.Sitemap {
  const treePath = `/tree/${tree.id}`
  return [
    entry(treePath, tree.updatedAt),
    ...tree.members.map((member) => entry(`${treePath}/member/${member.id}`, member.updatedAt)),
  ]
}

function entry(path: string, lastModified?: Date): MetadataRoute.Sitemap[number] {
  return { url: new URL(path, appBaseUrl()).toString(), ...(lastModified ? { lastModified } : {}) }
}
