import { useQuery } from '@tanstack/vue-query'
import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import { researchEventsQuery } from '../queries/research.ts'

/** Follows a Research live and exposes what the Lead should see. */
export function useResearchStream(researchId: MaybeRefOrGetter<string>) {
  const query = useQuery(computed(() => researchEventsQuery(toValue(researchId))))

  const findings = computed(() =>
    (query.data.value ?? []).flatMap((event) => (event.type === 'finding' ? [event.finding] : [])),
  )

  return {
    findings,
    isStreaming: computed(() => query.fetchStatus.value === 'fetching'),
    hasFailed: computed(() => query.isError.value),
  }
}
