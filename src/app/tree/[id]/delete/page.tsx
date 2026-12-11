import type { Metadata } from 'next'
import { deleteTreeAction } from '@/app/actions/tree-actions'
import { TreeManagementRefusal } from '@/app/tree/[id]/tree-management-refusal'
import type { TreeDeletionImpact } from '@/core/use-cases/get-tree-deletion-impact'
import { requireCurrentUser } from '@/infrastructure/auth/current-user'
import { container } from '@/infrastructure/di/container'
import { TreeDeletionForm } from '@/presentation/components/forms/tree-deletion-form'
import { CollaboratorBreadcrumbs } from '@/presentation/components/navigation/collaborator-breadcrumbs'
import { deletionLosses, treeSettingsHref } from '@/presentation/mappers/tree-deletion-view-models'
import { TREE_DELETION_MESSAGES } from '@/presentation/messages/tree-deletion-messages'
import { treeLinkOf } from '@/presentation/navigation/breadcrumbs'

type DeleteTreePageProps = Readonly<{ params: Promise<{ id: string }> }>

export const metadata: Metadata = {
  title: TREE_DELETION_MESSAGES.pageTitle,
  robots: { index: false },
}

export default async function DeleteTreePage({ params }: DeleteTreePageProps) {
  const { id } = await params
  const currentUser = await requireCurrentUser()
  const result = await container
    .getTreeDeletionImpact()
    .execute({ treeId: id, viewerId: currentUser.id })
  if (result.ok) return <DeleteTreeConfirmation impact={result.value} />
  return (
    <TreeManagementRefusal
      treeId={id}
      error={result.error}
      ownerOnly={TREE_DELETION_MESSAGES.ownerOnly}
    />
  )
}

/** Everything that will be lost, said plainly, before the owner may confirm. */
function DeleteTreeConfirmation({ impact }: Readonly<{ impact: TreeDeletionImpact }>) {
  const { id, name } = impact
  return (
    <section aria-labelledby="delete-tree-title" className="max-w-2xl space-y-6">
      <CollaboratorBreadcrumbs
        tree={treeLinkOf({ id, name })}
        current={TREE_DELETION_MESSAGES.breadcrumb}
      />
      <header className="space-y-3">
        <h1 id="delete-tree-title" className="text-3xl font-bold">
          {TREE_DELETION_MESSAGES.title(name)}
        </h1>
        <p className="text-lg font-medium text-brand-dark">{TREE_DELETION_MESSAGES.lead}</p>
      </header>
      <section
        aria-labelledby="tree-losses-title"
        className="space-y-3 rounded-lg border border-brand-dark/40 bg-white p-5"
      >
        <h2 id="tree-losses-title" className="text-xl font-semibold">
          {TREE_DELETION_MESSAGES.lossesTitle}
        </h2>
        <ul className="list-disc space-y-1.5 pl-5">
          {deletionLosses(impact).map((loss) => (
            <li key={loss}>{loss}</li>
          ))}
        </ul>
      </section>
      <p className="text-muted-foreground">{TREE_DELETION_MESSAGES.noExport}</p>
      <section aria-labelledby="confirm-deletion-title" className="space-y-4">
        <h2 id="confirm-deletion-title" className="text-xl font-semibold">
          {TREE_DELETION_MESSAGES.confirmTitle}
        </h2>
        <TreeDeletionForm
          action={deleteTreeAction.bind(null, id)}
          treeName={name}
          cancelHref={treeSettingsHref(id)}
        />
      </section>
    </section>
  )
}
