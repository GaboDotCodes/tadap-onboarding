import { describe, expect, test } from 'vitest'
import { createApp } from '../src/app.ts'
import { manualClock, readSseMessages, scriptedResearchEngine } from './support.ts'

const finding = {
  type: 'finding',
  finding: {
    text: 'Encontré tu web: dapta.ai',
    kind: 'website',
    source: { label: 'dapta.ai', url: 'https://dapta.ai' },
  },
}

function buildApp(events: unknown[] = [finding]) {
  const clock = manualClock()
  const app = createApp({
    providers: { researchEngine: scriptedResearchEngine(events) },
    config: { clock, researchTtlMs: 60 * 60 * 1000, posthog: null },
  })
  return { app, clock }
}

async function startResearch(app: ReturnType<typeof createApp>, business = 'https://dapta.ai') {
  return app.request('/api/research', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ business }),
  })
}

describe('Research', () => {
  test('a submitted Business streams the Findings of its Research', async () => {
    const { app } = buildApp()

    const created = await startResearch(app)
    expect(created.status).toBe(201)
    const { researchId } = (await created.json()) as { researchId: string }

    const stream = await app.request(`/api/research/${researchId}/events`)
    expect(stream.headers.get('content-type')).toContain('text/event-stream')
    expect(await readSseMessages(stream)).toEqual([finding])
  })

  test('a Business that is blank is rejected before any Research starts', async () => {
    const { app } = buildApp()

    const response = await startResearch(app, '   ')

    expect(response.status).toBe(400)
  })

  test('events that break the shared contract never reach the stream', async () => {
    const { app } = buildApp([{ type: 'finding', finding: { text: '' } }, { type: 'nope' }, finding])

    const { researchId } = (await (await startResearch(app)).json()) as { researchId: string }
    const stream = await app.request(`/api/research/${researchId}/events`)

    expect(await readSseMessages(stream)).toEqual([finding])
  })

  test('Findings that happen after the Lead connects arrive live', async () => {
    let release!: () => void
    const gate = new Promise<void>((resolve) => (release = resolve))
    const clock = manualClock()
    const app = createApp({
      providers: {
        researchEngine: {
          async *research() {
            await gate
            yield finding
          },
        },
      },
      config: { clock, researchTtlMs: 60_000, posthog: null },
    })

    const { researchId } = (await (await startResearch(app)).json()) as { researchId: string }
    const stream = await app.request(`/api/research/${researchId}/events`)
    release()

    expect(await readSseMessages(stream)).toEqual([finding])
  })

  test('an unknown Research has no stream', async () => {
    const { app } = buildApp()

    const response = await app.request('/api/research/does-not-exist/events')

    expect(response.status).toBe(404)
  })

  test('a Research is forgotten an hour after it started', async () => {
    const { app, clock } = buildApp()
    const { researchId } = (await (await startResearch(app)).json()) as { researchId: string }

    clock.advance(60 * 60 * 1000)
    const response = await app.request(`/api/research/${researchId}/events`)

    expect(response.status).toBe(404)
  })
})
