import type { InjectionKey } from 'vue'

/** Funnel events, named as in the spec. */
export type AnalyticsEvent = 'landing_viewed' | 'business_submitted'

/** Port for product analytics. PostHog in production, a recorder in tests. */
export interface Analytics {
  capture(event: AnalyticsEvent, properties?: Record<string, unknown>): void
}

export const AnalyticsKey: InjectionKey<Analytics> = Symbol('Analytics')

export const noopAnalytics: Analytics = { capture: () => {} }

/**
 * Analytics that can be used right away while the real client is still
 * loading: events are buffered and flushed once it is ready.
 */
export function deferredAnalytics(ready: Promise<Analytics>): Analytics {
  let target: Analytics | undefined
  const buffer: Parameters<Analytics['capture']>[] = []

  void ready
    .catch(() => noopAnalytics)
    .then((analytics) => {
      target = analytics
      for (const args of buffer.splice(0)) analytics.capture(...args)
    })

  return {
    capture: (...args) => (target ? target.capture(...args) : void buffer.push(args)),
  }
}
