import 'server-only'
import { suggestionDecision } from '@/app/api/tree/[id]/graph/connections/[suggestionId]/suggestion-decision'
import { container } from '@/infrastructure/di/container'

export const POST = suggestionDecision((input) => container.acceptSuggestion().execute(input))
