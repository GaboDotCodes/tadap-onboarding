import { createApp } from 'vue'
import { createWebHistory } from 'vue-router'
import App from './App.vue'
import { deferredAnalytics } from './analytics/analytics.ts'
import { createPosthogAnalytics } from './analytics/posthog.ts'
import { fetchPublicConfig } from './api/client.ts'
import { createTadap } from './tadap.ts'
import './styles.css'

const analytics = deferredAnalytics(
  fetchPublicConfig(AbortSignal.timeout(5000)).then((config) => createPosthogAnalytics(config.posthog)),
)

const { plugin } = createTadap({ analytics, history: createWebHistory() })

createApp(App).use(plugin).mount('#app')
