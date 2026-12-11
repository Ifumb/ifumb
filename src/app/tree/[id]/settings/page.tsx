import type { Metadata } from 'next'
import Link from 'next/link'
import { updateTreeAction } from '@/app/actions/tree-actions'
import { loadTreeOverview } from '@/app/tree/[id]/load-tree-overview'
import { TreeManagementRefusal } from '@/app/tree/[id]/tree-management-refusal'
import type { TreeSettings } from '@/core/use-cases/get-tree-settings'
import { requireCurrentUser } from '@/infrastructure/auth/current-user'
import { container } from '@/infrastructure/di/container'
import { TreeForm } from '@/presentation/components/forms/tree-form'
import { ButtonLink } from '@/presentation/components/ui/button-link'
import { UPDATE_TREE_SUBMIT } from '@/presentation/forms/tree-form'
import { CollaboratorBreadcrumbs } from '@/presentation/components/navigation/collaborator-breadcrumbs'
import { treeLinkOf } from '@/presentation/navigation/breadcrumbs'
import { treeDeletionHref } from '@/presentation/mappers/tree-deletion-view-models'
import { TREE_DELETION_MESSAGES } from '@/presentation/messages/tree-deletion-messages'

const OWNER_ONLY =
  'Seul le propriétaire de l’arbre peut modifier son nom, sa description et sa visibilité.'

type SettingsPageProps = Readonly<{ params: Promise<{ id: string }> }>

export async function generateMetadata({ params }: SettingsPageProps): Promise<Metadata> {
  const { result } = await loadTreeOverview((await params).id)
  const title = result.ok ? `Modifier — ${result.value.name}` : 'Modifier un arbre'
  return { title, robots: { index: false } }
}

export default async function TreeSettingsPage({ params }: SettingsPageProps) {
  const { id } = await params
  const currentUser = await requireCurrentUser()
  const result = await container.getTreeSettings().execute({ treeId: id, viewerId: currentUser.id })
  if (result.ok) return <TreeSettings settings={result.value} />
  return <TreeManagementRefusal treeId={id} error={result.error} ownerOnly={OWNER_ONLY} />
}

function TreeSettings({ settings }: Readonly<{ settings: TreeSettings }>) {
  const { id, name, description, visibility } = settings
  return (
    <section aria-labelledby="tree-settings-title" className="space-y-6">
      <CollaboratorBreadcrumbs tree={treeLinkOf({ id, name })} current="Modifier l’arbre" />
      <h1 id="tree-settings-title" className="text-3xl font-bold">
        Modifier l’arbre
      </h1>
      <TreeForm
        action={updateTreeAction.bind(null, id)}
        submit={UPDATE_TREE_SUBMIT}
        initialValues={{ name, description: description ?? '', visibility }}
      />
      <p>
        <Link href={`/tree/${id}/collaborators`}>Gérer les collaborateurs</Link>
      </p>
      <DeleteTreeSection treeId={id} />
    </section>
  )
}

/** Kept apart, at the bottom, behind its own page: deleting is never one click from editing. */
function DeleteTreeSection({ treeId }: Readonly<{ treeId: string }>) {
  return (
    <section
      aria-labelledby="delete-tree-title"
      className="space-y-3 rounded-lg border border-earth-bark/30 bg-white p-5"
    >
      <h2 id="delete-tree-title" className="text-xl font-semibold">
        {TREE_DELETION_MESSAGES.settingsTitle}
      </h2>
      <p className="text-muted-foreground">{TREE_DELETION_MESSAGES.settingsLead}</p>
      <ButtonLink href={treeDeletionHref(treeId)} variant="secondary">
        {TREE_DELETION_MESSAGES.settingsLink}
      </ButtonLink>
    </section>
  )
}
