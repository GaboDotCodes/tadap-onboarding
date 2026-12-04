import { z } from 'zod'

/** Runtime configuration the API exposes to the browser. Never holds secrets. */
export const PublicConfig = z.object({
  posthog: z
    .object({
      key: z.string().min(1),
      host: z.url(),
    })
    .nullable(),
})
export type PublicConfig = z.infer<typeof PublicConfig>
