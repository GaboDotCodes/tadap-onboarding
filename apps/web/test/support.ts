import { render } from '@testing-library/vue'
import { createMemoryHistory } from 'vue-router'
import App from '../src/App.vue'
import type { Analytics, AnalyticsEvent } from '../src/analytics/analytics.ts'
import { createTadap } from '../src/tadap.ts'

export function recordingAnalytics() {
  const events: AnalyticsEvent[] = []
  const analytics: Analytics = { capture: (event) => void events.push(event) }
  return { analytics, events }
}

/** Mounts the whole app at `path`, with the network left to MSW. */
export async function renderApp(path = '/') {
  const { analytics, events } = recordingAnalytics()
  const { plugin, router } = createTadap({ analytics, history: createMemoryHistory() })
  await router.push(path)
  await router.isReady()
  const result = render(App, { global: { plugins: [plugin] } })
  return { ...result, analyticsEvents: events }
}
