import { z } from 'zod'

const Env = z.object({
  PORT: z.coerce.number().int().positive().default(3000),
  RESEARCH_TTL_MINUTES: z.coerce.number().positive().default(60),
  POSTHOG_KEY: z.string().optional(),
  POSTHOG_HOST: z.url().default('https://us.i.posthog.com'),
})

export type Env = z.infer<typeof Env>

/** Reads the backend environment; empty values count as unset. */
export function readEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const defined = Object.fromEntries(Object.entries(source).filter(([, value]) => value !== ''))
  return Env.parse(defined)
}
