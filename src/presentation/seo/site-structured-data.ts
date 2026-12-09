import {
  SITE_DESCRIPTION,
  SITE_LANGUAGE,
  SITE_NAME,
  SITE_TITLE,
} from '@/presentation/seo/site-identity'

const SCHEMA_CONTEXT = 'https://schema.org'
const LOGO_PATH = '/icon/large'

/** schema.org description of the site and its publisher, which lets search show name and logo. */
export function siteStructuredData(baseUrl: URL) {
  const home = new URL('/', baseUrl).toString()
  const organization = {
    '@type': 'Organization',
    '@id': `${home}#organization`,
    name: SITE_NAME,
    url: home,
    logo: new URL(LOGO_PATH, baseUrl).toString(),
  }
  return {
    '@context': SCHEMA_CONTEXT,
    '@graph': [
      organization,
      {
        '@type': 'WebSite',
        '@id': `${home}#website`,
        name: SITE_NAME,
        alternateName: SITE_TITLE,
        description: SITE_DESCRIPTION,
        inLanguage: SITE_LANGUAGE,
        url: home,
        publisher: { '@id': organization['@id'] },
      },
    ],
  }
}

/**
 * JSON for a `<script type="application/ld+json">`.
 * reason: `<` is escaped so that no value can close the script element early.
 */
export function toJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\u003c')
}
