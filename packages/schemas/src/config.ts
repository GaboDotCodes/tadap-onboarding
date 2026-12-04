import { z } from 'zod'

/** Runtime configuration the API exposes to the browser. Never holds secrets. */
export const PosthogConfig = z.object({
  key: z.string().min(1),
  host: z.url(),
})
export type PosthogConfig = z.infer<typeof PosthogConfig>

export const PublicConfig = z.object({
  /** `null` turns analytics off: nothing is sent. */
  posthog: PosthogConfig.nullable(),
})
export type PublicConfig = z.infer<typeof PublicConfig>
