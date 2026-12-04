import type { BusinessInput } from '@tadap/schemas'

/**
 * Port: runs a Research for a Business and yields its events as they happen.
 * Events are `unknown` on purpose: the Research module validates each one
 * against the shared `ResearchEvent` schema before anyone sees it.
 */
export interface ResearchEngine {
  research(input: { business: BusinessInput }, signal: AbortSignal): AsyncIterable<unknown>
}
