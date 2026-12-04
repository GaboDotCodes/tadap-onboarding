import { injectStrict } from '../contexts/inject-strict.ts'
import { AnalyticsKey } from '../analytics/analytics.ts'

export function useAnalytics() {
  return injectStrict(AnalyticsKey)
}
