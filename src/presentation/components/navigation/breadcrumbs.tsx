import Link from 'next/link'
import type { ReactNode } from 'react'
import { Icon } from '@/presentation/components/ui/icon'
import type { Crumb } from '@/presentation/navigation/breadcrumbs'

type BreadcrumbsProps = Readonly<{
  trail: readonly Crumb[]
  /** The current page, last in the trail and not a link — the page's own heading may be it. */
  current: ReactNode
}>

const SEPARATOR = '/'

/**
 * A breadcrumb trail, as the WAI-ARIA pattern describes it: a labelled navigation landmark around an
 * ordered list, the current page marked with `aria-current`. The first step carries the back arrow
 * and keeps its name on small screens, where only the arrow is shown.
 */
export function Breadcrumbs({ trail, current }: BreadcrumbsProps) {
  return (
    <nav aria-label="Fil d’Ariane" className="breadcrumbs">
      <ol>
        {trail.map((crumb, index) => (
          <li key={crumb.href}>
            <Link
              href={crumb.href}
              prefetch={false}
              aria-label={index === 0 ? crumb.label : undefined}
            >
              {index === 0 && <Icon name="back" />}
              <span className={index === 0 ? 'hidden sm:inline' : undefined}>{crumb.label}</span>
            </Link>
            <span className="breadcrumbs-separator" aria-hidden="true">
              {SEPARATOR}
            </span>
          </li>
        ))}
        <li aria-current="page" className="breadcrumbs-current">
          {current}
        </li>
      </ol>
    </nav>
  )
}
