import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query'
import type { Plugin } from 'vue'
import type { RouterHistory } from 'vue-router'
import { AnalyticsKey, type Analytics } from './analytics/analytics.ts'
import { createAppRouter } from './router.ts'

/** Everything the app needs installed, built from its providers. */
export function createTadap({ analytics, history }: { analytics: Analytics; history: RouterHistory }) {
  const router = createAppRouter(history)
  const queryClient = new QueryClient()

  const plugin: Plugin = {
    install(app) {
      app.use(router)
      app.use(VueQueryPlugin, { queryClient })
      app.provide(AnalyticsKey, analytics)
    },
  }

  return { plugin, router }
}
