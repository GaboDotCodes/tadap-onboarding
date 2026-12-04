import { Hono } from 'hono'
import type { PublicConfig } from '@tadap/schemas'
import type { Clock } from './providers/clock.ts'
import type { ResearchEngine } from './providers/research-engine.ts'
import { createResearchStore } from './research/research-store.ts'
import { configRoutes } from './routes/config.ts'
import { researchRoutes } from './routes/research.ts'

export interface Providers {
  researchEngine: ResearchEngine
}

export interface AppConfig {
  clock: Clock
  /** How long a Research stays in memory (ADR-0002). */
  researchTtlMs: number
  posthog: PublicConfig['posthog']
}

/** Builds the API from its providers and configuration: the API's test seam. */
export function createApp({ providers, config }: { providers: Providers; config: AppConfig }) {
  const store = createResearchStore({
    engine: providers.researchEngine,
    clock: config.clock,
    ttlMs: config.researchTtlMs,
    onInvalidEvent: (event, error) => console.warn('Dropped invalid Research event', event, error),
  })

  return new Hono()
    .basePath('/api')
    .get('/health', (c) => c.json({ ok: true }))
    .route('/config', configRoutes({ posthog: config.posthog }))
    .route('/research', researchRoutes(store))
}
