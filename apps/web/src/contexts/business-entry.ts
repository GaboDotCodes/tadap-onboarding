import type { InjectionKey } from 'vue'
import type { useBusinessEntry } from '../composables/useBusinessEntry.ts'

export type BusinessEntryContext = ReturnType<typeof useBusinessEntry>
export const BusinessEntryKey: InjectionKey<BusinessEntryContext> = Symbol('BusinessEntryContext')
