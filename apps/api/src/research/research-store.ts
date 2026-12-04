import { randomUUID } from 'node:crypto'
import { ResearchEvent, type BusinessInput } from '@tadap/schemas'
import type { Clock } from '../providers/clock.ts'
import type { ResearchEngine } from '../providers/research-engine.ts'

type Listener = () => void

interface Research {
  readonly id: string
  readonly createdAt: number
  readonly events: ResearchEvent[]
  finished: boolean
  readonly listeners: Set<Listener>
  readonly abort: AbortController
}

export interface ResearchSubscription {
  /** Every validated event of the Research, past and future, until it finishes. */
  events(signal: AbortSignal): AsyncIterable<ResearchEvent>
}

/**
 * Keeps Researches in memory (ADR-0002): starts them on the engine, validates
 * every event against the shared contract and lets any number of clients
 * follow them. A Research is forgotten once `ttlMs` has passed.
 */
export function createResearchStore(deps: {
  engine: ResearchEngine
  clock: Clock
  ttlMs: number
  onInvalidEvent: (event: unknown, error: unknown) => void
  /** The engine threw: the Research ends with whatever it had found. */
  onEngineFailure: (error: unknown) => void
}) {
  const researches = new Map<string, Research>()

  function isExpired(research: Research) {
    return deps.clock.now() - research.createdAt >= deps.ttlMs
  }

  function sweepExpired() {
    for (const research of researches.values()) {
      if (isExpired(research)) {
        research.abort.abort()
        researches.delete(research.id)
      }
    }
  }

  function notify(research: Research) {
    for (const listener of research.listeners) listener()
  }

  async function run(research: Research, business: BusinessInput) {
    try {
      for await (const raw of deps.engine.research({ business }, research.abort.signal)) {
        const parsed = ResearchEvent.safeParse(raw)
        if (!parsed.success) {
          deps.onInvalidEvent(raw, parsed.error)
          continue
        }
        research.events.push(parsed.data)
        notify(research)
      }
    } catch (error) {
      if (!research.abort.signal.aborted) deps.onEngineFailure(error)
    } finally {
      research.finished = true
      notify(research)
    }
  }

  return {
    start(business: BusinessInput): string {
      sweepExpired()
      const research: Research = {
        id: randomUUID(),
        createdAt: deps.clock.now(),
        events: [],
        finished: false,
        listeners: new Set(),
        abort: new AbortController(),
      }
      researches.set(research.id, research)
      void run(research, business)
      return research.id
    },

    subscribe(id: string): ResearchSubscription | undefined {
      const research = researches.get(id)
      if (!research || isExpired(research)) return undefined

      return {
        async *events(signal) {
          let next = 0
          while (!signal.aborted) {
            while (next < research.events.length) yield research.events[next++]!
            if (research.finished) return
            await new Promise<void>((resolve) => {
              const done = () => {
                research.listeners.delete(done)
                signal.removeEventListener('abort', done)
                resolve()
              }
              research.listeners.add(done)
              signal.addEventListener('abort', done)
            })
          }
        },
      }
    },
  }
}

export type ResearchStore = ReturnType<typeof createResearchStore>
