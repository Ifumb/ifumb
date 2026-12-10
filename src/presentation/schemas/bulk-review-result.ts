import { z } from 'zod'
import { bulkReviewSummaryMessage } from '@/presentation/messages/pending-change-messages'
import { RESULT_PARAM } from '@/presentation/schemas/review-schema'

export type BulkReviewSummary = {
  readonly approved: number
  readonly rejected: number
  readonly skipped: number
}

const BULK = 'bulk'

const count = z
  .string()
  .regex(/^\d+$/)
  .transform(Number)
  .pipe(z.number().int().nonnegative().safe())
const summarySchema = z.object({
  [RESULT_PARAM]: z.literal(BULK),
  approved: count,
  rejected: count,
  skipped: count,
})

/** The query a bulk review redirects with, read back by `bulkReviewMessage`. */
export function bulkReviewQuery({ approved, rejected, skipped }: BulkReviewSummary): string {
  return new URLSearchParams({
    [RESULT_PARAM]: BULK,
    approved: String(approved),
    rejected: String(rejected),
    skipped: String(skipped),
  }).toString()
}

// reason: la confirmation survit au remplacement de la liste, sans accepter de texte arbitraire dans l’URL.
export function bulkReviewMessage(
  query: Record<string, string | string[] | undefined>,
): string | null {
  const parsed = summarySchema.safeParse(query)
  return parsed.success ? bulkReviewSummaryMessage(parsed.data) : null
}
