import type { PosthogConfig } from '@tadap/schemas'
import { describe, expect, test } from 'vitest'
import { createApp } from '../src/app.ts'
import { manualClock, scriptedResearchEngine } from './support.ts'

function appWith(posthog: PosthogConfig | null) {
  return createApp({
    providers: { researchEngine: scriptedResearchEngine([]), clock: manualClock() },
    config: { researchTtlMs: 60_000, posthog },
  })
}

describe('Public config', () => {
  test('tells the browser where to send PostHog events', async () => {
    const app = appWith({ key: 'phc_test', host: 'https://us.i.posthog.com' })

    const response = await app.request('/api/config')

    expect(await response.json()).toEqual({
      posthog: { key: 'phc_test', host: 'https://us.i.posthog.com' },
    })
  })

  test('turns PostHog off when no key is configured', async () => {
    const app = appWith(null)

    const response = await app.request('/api/config')

    expect(await response.json()).toEqual({ posthog: null })
  })

  test('reports the API as healthy', async () => {
    const app = appWith(null)

    const response = await app.request('/api/health')

    expect(response.status).toBe(200)
  })
})
