import { loadTreeOverview } from '@/app/tree/[id]/load-tree-overview'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { loadMemberProfile } from '@/app/tree/[id]/member/[memberId]/load-member-profile'
import { appBaseUrl } from '@/infrastructure/config/app-url'
import { configuredMemberPhotoSource } from '@/infrastructure/config/member-photos'
import { StructuredData } from '@/presentation/components/seo/structured-data'
import { breadcrumbStructuredData } from '@/presentation/seo/breadcrumb-structured-data'
import { toMemberProfileViewModel } from '@/presentation/mappers/member-view-models'
import { MemberProfileView } from '@/presentation/views/member-profile-view'
import { PrivateTreeView } from '@/presentation/views/private-tree-view'

type MemberPageProps = Readonly<{ params: Promise<{ id: string; memberId: string }> }>

const NOT_FOUND_KINDS = new Set(['TREE_NOT_FOUND', 'MEMBER_NOT_FOUND'])

export async function generateMetadata({ params }: MemberPageProps): Promise<Metadata> {
  const { id, memberId } = await params
  const { result } = await loadMemberProfile(id, memberId)
  if (!result.ok) {
    // Neither the member nor the tree of a page the visitor may not read is ever named.
    const title = NOT_FOUND_KINDS.has(result.error.kind) ? 'Fiche introuvable' : 'Arbre privé'
    return { title, robots: { index: false } }
  }
  const { member, tree, visibilityMask } = result.value
  const culture = [member.tribe, member.ethnicity].filter(Boolean).join(', ')
  return {
    title: toMemberProfileViewModel(result.value).name,
    description: `Fiche généalogique dans l’arbre ${tree.name}${culture ? ` — ${culture}` : ''}.`,
    alternates: { canonical: `/tree/${tree.id}/member/${memberId}` },
    // A masked profile shows little to visitors and its family asked for discretion: not indexed.
    robots: { index: tree.isPublic && visibilityMask === 'STANDARD' },
  }
}

export default async function MemberPage({ params }: MemberPageProps) {
  const { id, memberId } = await params
  const { signedIn, result } = await loadMemberProfile(id, memberId)

  if (result.ok) {
    const tree = await loadTreeOverview(id)
    const profile = toMemberProfileViewModel(
      result.value,
      configuredMemberPhotoSource(),
      tree.result.ok ? tree.result.value.role : 'VIEWER',
    )
    const { tree: place, visibilityMask } = result.value
    const indexable = place.isPublic && visibilityMask === 'STANDARD'
    return (
      <>
        {indexable && (
          <StructuredData
            data={breadcrumbStructuredData(
              profile.trail,
              { label: profile.name, path: `/tree/${id}/member/${memberId}` },
              appBaseUrl(),
            )}
          />
        )}
        <MemberProfileView profile={profile} />
      </>
    )
  }
  if (NOT_FOUND_KINDS.has(result.error.kind)) notFound()
  return <PrivateTreeView treeId={id} signedIn={signedIn} />
}
