import { z } from 'zod'

/** What the Lead types to identify their Business: a URL or a handle. */
export const BusinessInput = z.string().trim().min(1).max(500)
export type BusinessInput = z.infer<typeof BusinessInput>

export const CreateResearchRequest = z.object({
  business: BusinessInput,
})
export type CreateResearchRequest = z.infer<typeof CreateResearchRequest>

export const CreateResearchResponse = z.object({
  researchId: z.string().min(1),
})
export type CreateResearchResponse = z.infer<typeof CreateResearchResponse>

export const FindingSource = z.object({
  label: z.string().min(1),
  url: z.url().optional(),
})
export type FindingSource = z.infer<typeof FindingSource>

/** A concrete fact the Research discovers and shows to the Lead live. */
export const Finding = z.object({
  text: z.string().min(1),
  kind: z.enum(['website', 'social_profile', 'search', 'mention']),
  source: FindingSource,
})
export type Finding = z.infer<typeof Finding>

export const FindingEvent = z.object({
  type: z.literal('finding'),
  finding: Finding,
})
export type FindingEvent = z.infer<typeof FindingEvent>

/**
 * Contract of the Research event stream (SSE). Each message's `data` is one of
 * these, discriminated by `type`. New event types are added to this union.
 */
export const ResearchEvent = z.discriminatedUnion('type', [FindingEvent])
export type ResearchEvent = z.infer<typeof ResearchEvent>
