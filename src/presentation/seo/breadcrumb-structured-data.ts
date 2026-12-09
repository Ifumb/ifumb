import type { Crumb } from '@/presentation/navigation/breadcrumbs'

const SCHEMA_CONTEXT = 'https://schema.org'

type CurrentPage = Readonly<{ label: string; path: string }>

/** schema.org trail of a page, which lets search results show "Explorer › Famille Diallo". */
export function breadcrumbStructuredData(
  trail: readonly Crumb[],
  current: CurrentPage,
  baseUrl: URL,
) {
  const steps = [...trail.map(({ label, href }) => ({ label, path: href })), current]
  return {
    '@context': SCHEMA_CONTEXT,
    '@type': 'BreadcrumbList',
    itemListElement: steps.map(({ label, path }, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: label,
      item: new URL(path, baseUrl).toString(),
    })),
  }
}
