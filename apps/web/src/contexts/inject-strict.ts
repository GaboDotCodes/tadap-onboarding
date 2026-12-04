import { inject, type InjectionKey } from 'vue'

/** `inject` that fails loudly when nothing above provided the key. */
export function injectStrict<T>(key: InjectionKey<T>): T {
  const value = inject(key)
  if (value === undefined) throw new Error(`Nothing provides ${String(key.description)}`)
  return value
}
