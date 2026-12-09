import { toJsonLd } from '@/presentation/seo/site-structured-data'

/** Machine-readable facts about the page for search engines; invisible to people. */
export function StructuredData({ data }: Readonly<{ data: unknown }>) {
  // reason: JSON-LD must be the script's raw text; toJsonLd escapes `<`, so nothing can break out.
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toJsonLd(data) }} />
}
