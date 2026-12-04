import { z } from 'zod'

/** Body of every error response from the API. */
export const ApiErrorBody = z.object({
  error: z.enum(['invalid_business', 'research_not_found']),
})
export type ApiErrorBody = z.infer<typeof ApiErrorBody>

export const HealthResponse = z.object({ ok: z.literal(true) })
export type HealthResponse = z.infer<typeof HealthResponse>
