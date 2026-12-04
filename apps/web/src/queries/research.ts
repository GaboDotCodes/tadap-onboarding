import { experimental_streamedQuery as streamedQuery, queryOptions, useMutation } from '@tanstack/vue-query'
import { createResearch, streamResearchEvents } from '../api/client.ts'
import { researchKeys } from './keys.ts'

export function useCreateResearchMutation() {
  return useMutation({ mutationFn: createResearch })
}

/** The Research's events, accumulated in the cache as they stream in. */
export function researchEventsQuery(researchId: string) {
  return queryOptions({
    queryKey: researchKeys.events(researchId),
    queryFn: streamedQuery({
      streamFn: ({ signal }) => streamResearchEvents(researchId, signal),
    }),
    staleTime: Infinity,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })
}
