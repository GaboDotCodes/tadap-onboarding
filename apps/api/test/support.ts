import type { ResearchEngine } from '../src/providers/research-engine.ts'

/** Reads a whole SSE response and returns the JSON payload of each message. */
export async function readSseMessages(response: Response): Promise<unknown[]> {
  const text = await response.text()
  return text
    .split('\n\n')
    .map((block) =>
      block
        .split('\n')
        .filter((line) => line.startsWith('data:'))
        .map((line) => line.slice('data:'.length).trimStart())
        .join('\n'),
    )
    .filter((data) => data.length > 0)
    .map((data) => JSON.parse(data))
}

/** A deterministic Research engine that emits the given events, in order. */
export function scriptedResearchEngine(events: unknown[]): ResearchEngine {
  return {
    async *research() {
      for (const event of events) yield event
    },
  }
}

export function manualClock(start = 0) {
  let now = start
  return {
    now: () => now,
    advance: (ms: number) => {
      now += ms
    },
  }
}
