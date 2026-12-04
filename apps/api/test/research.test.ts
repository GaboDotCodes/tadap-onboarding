import { CreateResearchResponse } from '@tadap/schemas'
import { describe, expect, test } from 'vitest'
import { createApp } from '../src/app.ts'
import type { ResearchEngine } from '../src/providers/research-engine.ts'
import { manualClock, readSseMessages, scriptedResearchEngine } from './support.ts'

const finding = {
  type: 'finding',
  finding: {
    text: 'Encontré tu web: dapta.ai',
    kind: 'website',
    source: { label: 'dapta.ai', url: 'https://dapta.ai' },
  },
}

function buildApp(researchEngine: ResearchEngine = scriptedResearchEngine([finding])) {
  const clock = manualClock()
  const app = createApp({
    providers: { researchEngine, clock },
    config: { researchTtlMs: 60 * 60 * 1000, posthog: null },
  })
  return { app, clock }
}

type App = ReturnType<typeof createApp>

function postResearch(app: App, business = 'https://dapta.ai') {
  return app.request('/api/research', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ business }),
  })
}

async function startResearch(app: App) {
  const response = await postResearch(app)
  expect(response.status).toBe(201)
  return CreateResearchResponse.parse(await response.json()).researchId
}

describe('Research', () => {
  test('a submitted Business streams the Findings of its Research', async () => {
    const { app } = buildApp()

    const researchId = await startResearch(app)

    const stream = await app.request(`/api/research/${researchId}/events`)
    expect(stream.headers.get('content-type')).toContain('text/event-stream')
    expect(await readSseMessages(stream)).toEqual([finding])
  })

  test('a Business that is blank is rejected before any Research starts', async () => {
    const { app } = buildApp()

    const response = await postResearch(app, '   ')

    expect(response.status).toBe(400)
  })

  test('events that break the shared contract never reach the stream', async () => {
    const { app } = buildApp(
      scriptedResearchEngine([{ type: 'finding', finding: { text: '' } }, { type: 'nope' }, finding]),
    )

    const researchId = await startResearch(app)
    const stream = await app.request(`/api/research/${researchId}/events`)

    expect(await readSseMessages(stream)).toEqual([finding])
  })

  test('Findings that happen after the Lead connects arrive live', async () => {
    let release!: () => void
    const gate = new Promise<void>((resolve) => (release = resolve))
    const { app } = buildApp({
      async *research() {
        await gate
        yield finding
      },
    })

    const researchId = await startResearch(app)
    const stream = await app.request(`/api/research/${researchId}/events`)
    release()

    expect(await readSseMessages(stream)).toEqual([finding])
  })

  test('an engine that fails ends the stream with what it found, and the API keeps serving', async () => {
    const { app } = buildApp({
      async *research() {
        yield finding
        throw new Error('provider exploded')
      },
    })

    const researchId = await startResearch(app)
    const stream = await app.request(`/api/research/${researchId}/events`)

    expect(await readSseMessages(stream)).toEqual([finding])
    expect((await app.request('/api/health')).status).toBe(200)
  })

  test('an unknown Research has no stream', async () => {
    const { app } = buildApp()

    const response = await app.request('/api/research/does-not-exist/events')

    expect(response.status).toBe(404)
  })

  test('a Research is forgotten an hour after it started', async () => {
    const { app, clock } = buildApp()
    const researchId = await startResearch(app)

    clock.advance(60 * 60 * 1000)
    const response = await app.request(`/api/research/${researchId}/events`)

    expect(response.status).toBe(404)
  })
})
