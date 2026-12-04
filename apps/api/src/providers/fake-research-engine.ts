import type { ResearchEngine } from './research-engine.ts'

/**
 * Stand-in engine until the real one (Claude) lands: emits a single test
 * Finding that echoes the Business the Lead submitted.
 */
export function createFakeResearchEngine(): ResearchEngine {
  return {
    async *research({ business }) {
      yield {
        type: 'finding',
        finding: {
          text: `Hallazgo de prueba: empecé a investigar ${business}`,
          kind: 'website',
          source: { label: business },
        },
      }
    },
  }
}
