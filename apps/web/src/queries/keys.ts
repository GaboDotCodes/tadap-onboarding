/** Query key factory: every TanStack Query key in the app comes from here. */
export const researchKeys = {
  all: ['research'] as const,
  detail: (researchId: string) => [...researchKeys.all, researchId] as const,
  events: (researchId: string) => [...researchKeys.detail(researchId), 'events'] as const,
}
