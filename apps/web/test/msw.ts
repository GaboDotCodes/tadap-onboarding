import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'

export const server = setupServer()

/** A Research event stream that sends the given payloads as SSE messages and ends. */
export function researchStream(researchId: string, events: unknown[]) {
  return http.get(`/api/research/${researchId}/events`, () => {
    const body = events.map((event) => `data: ${JSON.stringify(event)}\n\n`).join('')
    return new HttpResponse(body, { headers: { 'content-type': 'text/event-stream' } })
  })
}

export function researchCreated(researchId: string) {
  return http.post('/api/research', () => HttpResponse.json({ researchId }, { status: 201 }))
}
