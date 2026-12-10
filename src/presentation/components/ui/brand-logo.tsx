import type { Route } from 'next'
import Link from 'next/link'
import { SITE_NAME, SITE_TAGLINE } from '@/presentation/seo/site-identity'

type BrandLogoProps = Readonly<{ href: Route }>

// reason: le logo IFUMB est partage par le header de l'app, celui de la landing et son pied de page.
export function BrandLogo({ href }: BrandLogoProps) {
  return (
    <Link
      href={href}
      prefetch={false}
      className="flex shrink-0 flex-col justify-center leading-tight no-underline max-md:min-h-11"
    >
      <span className="text-xl font-bold tracking-tight text-brand">{SITE_NAME}</span>
      <span className="hidden text-xs font-normal text-gray-500 sm:block">{SITE_TAGLINE}</span>
    </Link>
  )
}
