import { switchAccountAction } from '@/app/actions/auth-actions'
import { Button } from '@/presentation/components/ui/button'
import { ButtonLink } from '@/presentation/components/ui/button-link'
import { Icon } from '@/presentation/components/ui/icon'
import { privateTreeAccess } from '@/presentation/mappers/private-tree-access'
import { PRIVATE_TREE_MESSAGES as TEXT } from '@/presentation/messages/private-tree-messages'
import { LinkList } from '@/presentation/views/link-list'

type PrivateTreeViewProps = Readonly<{ treeId: string; signedIn: boolean }>

// The illustration borrows the graph's own pieces: dashed member cards around a union.
const EMPTY_CARD_CLASS_NAMES = [
  'flex h-16 w-20 items-center justify-center rounded-lg sm:h-20 sm:w-24',
  'border-2 border-dashed border-earth-sand bg-white/70 text-2xl font-semibold text-earth-sand',
].join(' ')
const UNION_CLASS_NAMES = [
  'flex size-9 items-center justify-center rounded-full',
  'border-2 border-brand-dark bg-earth-ivory text-brand-dark',
].join(' ')
const LOCK_CLASS_NAMES = [
  'flex size-11 items-center justify-center rounded-full',
  'border-2 border-earth-bark bg-white text-earth-bark shadow-sm',
].join(' ')
const LINK_CLASS_NAMES = 'h-0.5 w-4 bg-earth-bark/60 sm:w-6'
const DESCENT_CLASS_NAMES = 'h-5 w-0.5 bg-earth-bark/60'

/** A family of unknown cards behind a lock: says "a tree is here" without showing any of it. */
function LockedTreeIllustration() {
  return (
    <div aria-hidden="true" className="flex flex-col items-center">
      <div className="flex items-center">
        <span className={EMPTY_CARD_CLASS_NAMES}>?</span>
        <span className={LINK_CLASS_NAMES} />
        <span className={UNION_CLASS_NAMES}>
          <Icon name="heart" className="size-4" />
        </span>
        <span className={LINK_CLASS_NAMES} />
        <span className={EMPTY_CARD_CLASS_NAMES}>?</span>
      </div>
      <span className={DESCENT_CLASS_NAMES} />
      <span className={LOCK_CLASS_NAMES}>
        <Icon name="lock" className="size-5" />
      </span>
    </div>
  )
}

/** Shown instead of a tree the reader may not see; never reveals the tree's name. */
export function PrivateTreeView({ treeId, signedIn }: PrivateTreeViewProps) {
  const access = privateTreeAccess(treeId, signedIn)
  const steps = signedIn ? TEXT.signedInSteps : TEXT.anonymousSteps
  return (
    <section aria-labelledby="private-tree-title" className="mx-auto max-w-2xl space-y-8 py-4">
      <div className="space-y-5 rounded-2xl border border-earth-sand bg-white p-6 shadow-sm sm:p-8">
        <LockedTreeIllustration />
        <div className="space-y-3 text-center">
          <h1 id="private-tree-title" className="text-3xl font-bold text-balance">
            {TEXT.title}
          </h1>
          <p className="text-muted-foreground">{TEXT.lead}</p>
        </div>
        <div className="space-y-3">
          <h2 className="text-lg font-semibold">{TEXT.stepsTitle}</h2>
          <ol className="list-decimal space-y-2 pl-6 marker:font-semibold marker:text-brand">
            {steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </div>
        {signedIn ? (
          <div className="flex flex-wrap items-center gap-3">
            <form action={switchAccountAction}>
              <input type="hidden" name="redirect" value={access.returnPath} />
              <Button type="submit">{TEXT.switchAccount}</Button>
            </form>
            <ButtonLink href={access.dashboard} variant="secondary">
              {TEXT.myTrees}
            </ButtonLink>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <ButtonLink href={access.register}>{TEXT.register}</ButtonLink>
            <ButtonLink href={access.login} variant="secondary">
              {TEXT.login}
            </ButtonLink>
          </div>
        )}
      </div>
      <div className="space-y-2 text-center">
        <h2 className="text-lg font-semibold">{TEXT.elsewhereTitle}</h2>
        <p className="text-muted-foreground">{TEXT.elsewhereLead}</p>
        <div className="flex justify-center">
          <LinkList
            links={[
              { href: access.startOwn, label: TEXT.startOwn },
              { href: access.explore, label: TEXT.explore },
            ]}
          />
        </div>
      </div>
    </section>
  )
}
