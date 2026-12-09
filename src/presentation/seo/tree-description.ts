import { memberCountLabel } from '@/presentation/labels/tree-labels'
import { SITE_NAME } from '@/presentation/seo/site-identity'

type DescribedTree = Readonly<{ name: string; description: string | null; memberCount: number }>

/**
 * The search and share description of a tree: its own text, or a sentence built from its facts.
 * reason: trees carried over from the legacy app may hold an empty description, which `??` keeps
 * and which then left the page with no description at all.
 */
export function treeDescription({ name, description, memberCount }: DescribedTree): string {
  return (
    description?.trim() ||
    `Arbre généalogique ${name} sur ${SITE_NAME} : ${memberCountLabel(memberCount)}.`
  )
}
