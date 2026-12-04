import { serve } from '@hono/node-server'
import { createApp } from './app.ts'
import { readEnv } from './env.ts'
import { systemClock } from './providers/clock.ts'
import { createFakeResearchEngine } from './providers/fake-research-engine.ts'

const env = readEnv()

const app = createApp({
  providers: { researchEngine: createFakeResearchEngine() },
  config: {
    clock: systemClock,
    researchTtlMs: env.RESEARCH_TTL_MINUTES * 60 * 1000,
    posthog: env.POSTHOG_KEY ? { key: env.POSTHOG_KEY, host: env.POSTHOG_HOST } : null,
  },
})

const server = serve({ fetch: app.fetch, port: env.PORT }, ({ port }) => {
  console.log(`tadap API listening on :${port}`)
})

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => server.close(() => process.exit(0)))
}
