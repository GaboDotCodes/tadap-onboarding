import type { PublicConfig } from '@tadap/schemas'
import { noopAnalytics, type Analytics } from './analytics.ts'

/**
 * PostHog when the API hands out a key; otherwise nothing is sent. The SDK is
 * only downloaded when it is going to be used.
 */
export async function createPosthogAnalytics(
  config: PublicConfig['posthog'],
): Promise<Analytics> {
  if (!config) return noopAnalytics

  const { default: posthog } = await import('posthog-js')
  posthog.init(config.key, {
    api_host: config.host,
    person_profiles: 'identified_only',
    capture_pageview: false,
  })
  return { capture: (event, properties) => void posthog.capture(event, properties) }
}
