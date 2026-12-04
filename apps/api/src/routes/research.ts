import { Hono } from 'hono'
import { streamSSE } from 'hono/streaming'
import {
  CreateResearchRequest,
  type ApiErrorBody,
  type CreateResearchResponse,
} from '@tadap/schemas'
import type { ResearchStore } from '../research/research-store.ts'

export function researchRoutes(store: ResearchStore) {
  return new Hono()
    .post('/', async (c) => {
      const body = CreateResearchRequest.safeParse(await c.req.json().catch(() => null))
      if (!body.success) return c.json<ApiErrorBody>({ error: 'invalid_business' }, 400)

      const response: CreateResearchResponse = { researchId: store.start(body.data.business) }
      return c.json(response, 201)
    })
    .get('/:id/events', (c) => {
      const subscription = store.subscribe(c.req.param('id'))
      if (!subscription) return c.json<ApiErrorBody>({ error: 'research_not_found' }, 404)

      return streamSSE(c, async (stream) => {
        const abort = new AbortController()
        stream.onAbort(() => abort.abort())
        for await (const event of subscription.events(abort.signal)) {
          await stream.writeSSE({ data: JSON.stringify(event) })
        }
      })
    })
}
