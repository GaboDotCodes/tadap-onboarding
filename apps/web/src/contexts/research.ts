import type { InjectionKey } from 'vue'
import type { useResearchStream } from '../composables/useResearchStream.ts'

export type ResearchContext = ReturnType<typeof useResearchStream>
export const ResearchKey: InjectionKey<ResearchContext> = Symbol('ResearchContext')
