import { parseQueryChoice, type SearchParams } from '@/presentation/schemas/search-param-fields'

/** Query param the single-item suggestion/connection-request actions redirect through, to carry
 * their result — the resolved item leaves the NEW/PENDING list that same request revalidates
 * (same reason as `review-schema.ts`, modules 2.6b/2.7/3.1/3.2). */
export const RESULT_PARAM = 'result'

export const SUGGESTION_RESULTS = ['accepted', 'rejected'] as const
export type SuggestionResult = (typeof SUGGESTION_RESULTS)[number]

export const CONNECTION_REQUEST_RESULTS = ['approved', 'refused'] as const
export type ConnectionRequestResult = (typeof CONNECTION_REQUEST_RESULTS)[number]

export function parseSuggestionResult(searchParams: SearchParams): SuggestionResult | null {
  return parseQueryChoice(searchParams, RESULT_PARAM, SUGGESTION_RESULTS)
}

export function parseConnectionRequestResult(
  searchParams: SearchParams,
): ConnectionRequestResult | null {
  return parseQueryChoice(searchParams, RESULT_PARAM, CONNECTION_REQUEST_RESULTS)
}
