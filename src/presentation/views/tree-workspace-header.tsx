import { Breadcrumbs } from '@/presentation/components/navigation/breadcrumbs'
import { CopyTreeLink } from '@/presentation/components/navigation/copy-tree-link'
import { graphToolTriggerClassName } from '@/presentation/components/family-graph/graph-tool-trigger'
import { PhoneDisclosure } from '@/presentation/components/ui/phone-disclosure'
import Link from 'next/link'
import type { Route } from 'next'
import { Icon, type IconName } from '@/presentation/components/ui/icon'
import type { TreeViewModel } from '@/presentation/mappers/tree-view-models'

type TreeProps = Readonly<{ tree: TreeViewModel }>

// reason: le header regroupe les liens autorisés, leurs contrôles réels restent dans les use cases.
export function TreeWorkspaceHeader({
  tree,
  pendingCount,
  connectionCount,
}: TreeProps & Readonly<{ pendingCount: number; connectionCount: number }>) {
  return (
    <header className="tree-header">
      <Breadcrumbs
        trail={[tree.section]}
        current={
          <h1 id="tree-title" className="truncate text-sm font-semibold text-gray-800 sm:text-base">
            {tree.name}
          </h1>
        }
      />
      <PhoneDisclosure
        id="tree-header-actions"
        label="Actions de l’arbre"
        icon="more"
        closeOnOutsidePress
        className="tree-header-menu"
        buttonClassName="tree-header-menu-button icon-button"
        panelClassName="tree-header-actions"
      >
        <TreeActions tree={tree} pendingCount={pendingCount} connectionCount={connectionCount} />
      </PhoneDisclosure>
    </header>
  )
}

/** Every action the viewer is allowed: inline on a wide screen, in a menu on a phone. */
function TreeActions({
  tree,
  pendingCount,
  connectionCount,
}: TreeProps & Readonly<{ pendingCount: number; connectionCount: number }>) {
  return (
    <>
      {tree.settingsHref && (
        <TreeAction
          href={tree.settingsHref}
          icon="edit"
          label="Modifier"
          accessibleLabel="Modifier l’arbre"
        />
      )}
      {tree.settingsHref ? (
        <TreeAction
          href={tree.settingsHref}
          icon={tree.visibilityLabel === 'Public' ? 'globe' : 'lock'}
          label={tree.visibilityLabel}
        />
      ) : (
        <span className="text-xs text-gray-500">{tree.visibilityLabel}</span>
      )}
      {tree.settingsHref && <OwnerActions tree={tree} connectionCount={connectionCount} />}
      {tree.visibilityLabel === 'Public' && <CopyTreeLink href={tree.href} />}
      {tree.historyHref && (
        <TreeAction
          href={tree.historyHref}
          icon="history"
          label="Journal"
          accessibleLabel="Journal de l’arbre"
        />
      )}
      {pendingCount > 0 && (
        <TreeAction href={`${tree.href}/pending`} icon="edit" label={`Réviser (${pendingCount})`} />
      )}
    </>
  )
}

function OwnerActions({
  tree,
  connectionCount,
}: TreeProps & Readonly<{ connectionCount: number }>) {
  return (
    <>
      <Link
        href={`${tree.href}/collaborators?invite=1`}
        className="primary-action tree-header-invite"
        aria-label="Inviter"
      >
        <Icon name="invite" />
        <span>Inviter</span>
      </Link>
      <TreeAction href={`${tree.href}/collaborators`} icon="people" label="Collaborateurs" />
      {connectionCount > 0 && tree.connectionRequestsHref && (
        <TreeAction href={tree.connectionRequestsHref} icon="network" label="Demandes" />
      )}
    </>
  )
}

export function TreeAction<T extends string>({
  href,
  icon,
  label,
  accessibleLabel,
}: Readonly<{ href: Route<T>; icon: IconName; label: string; accessibleLabel?: string }>) {
  return (
    <Link
      href={href}
      className="tree-header-action"
      aria-label={accessibleLabel ?? label}
      title={accessibleLabel ?? label}
    >
      <Icon name={icon} />
      <span>{label}</span>
    </Link>
  )
}

// reason: le JSX garde ensemble la structure sémantique, ses libellés et les états de ce composant.
export function TreeGraphActions({ tree }: TreeProps) {
  return (
    <div className="graph-actions">
      {tree.newMemberHref && (
        <Link
          id="tour-btn-add-member"
          href={tree.newMemberHref}
          className="bg-brand hover:bg-brand-dark"
          aria-label="Ajouter un membre"
        >
          <Icon name="plus" />
          Membre
        </Link>
      )}
      {tree.newUnionHref && (
        <Link
          id="tour-btn-add-union"
          href={tree.newUnionHref}
          className="bg-forest hover:bg-forest-light"
          aria-label="Ajouter une union"
        >
          <Icon name="union" />
          Union
        </Link>
      )}
    </div>
  )
}

/** For a viewer only: an owner or editor gets the floating "Connexions" panel instead (module:
 * graph tools parity), which covers established links and suggestions inline — `tour-btn-connections`
 * belongs to that panel alone, not this nav menu. */
export function TreeConnections({ tree }: TreeProps) {
  return (
    <details>
      <summary className={`${graphToolTriggerClassName()} cursor-pointer list-none`}>
        <Icon name="network" />
        Connexions
      </summary>
      <nav aria-label="Connexions inter-arbres" className="flex flex-col gap-3">
        {tree.suggestionsHref && (
          <Link href={`${tree.href}/pending`}>Modifications en attente</Link>
        )}
        <Link href={tree.linksHref}>Liaisons inter-arbres</Link>
        {tree.suggestionsHref && <Link href={tree.suggestionsHref}>Suggestions inter-arbres</Link>}
        {tree.connectionRequestsHref && (
          <Link href={tree.connectionRequestsHref}>Demandes de connexion</Link>
        )}
      </nav>
    </details>
  )
}
