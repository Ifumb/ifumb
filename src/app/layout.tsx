import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import '@/app/globals.css'
import { appBaseUrl } from '@/infrastructure/config/app-url'
import { ToastRegion } from '@/presentation/components/feedback/toast-region'
import {
  SITE_DESCRIPTION,
  SITE_LANGUAGE,
  SITE_LOCALE,
  SITE_NAME,
  SITE_TITLE,
} from '@/presentation/seo/site-identity'
import { AppFooter } from '@/presentation/views/app-footer'
import { SiteHeader } from '@/presentation/views/site-header'

export const metadata: Metadata = {
  metadataBase: appBaseUrl(),
  title: { default: SITE_TITLE, template: `%s · ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  // Each page's title and description fill these cards; the image comes from `opengraph-image`.
  openGraph: { type: 'website', siteName: SITE_NAME, locale: SITE_LOCALE },
  twitter: { card: 'summary_large_image' },
}

type RootLayoutProps = Readonly<{ children: ReactNode; overlay: ReactNode }>

export default function RootLayout({ children, overlay }: RootLayoutProps) {
  return (
    <html lang={SITE_LANGUAGE}>
      <body>
        <a href="#main" className="skip-link">
          Aller au contenu
        </a>
        <SiteHeader />
        <main id="main" tabIndex={-1} className="page-shell">
          {children}
        </main>
        <AppFooter />
        {overlay}
        <ToastRegion />
      </body>
    </html>
  )
}
