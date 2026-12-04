import {
  CreateResearchResponse,
  PublicConfig,
  ResearchEvent,
  type CreateResearchRequest,
} from '@tadap/schemas'
import { EventSourceParserStream } from 'eventsource-parser/stream'

/**
 * Layer 1: talks HTTP to the tadap API. Everything that comes off the network
 * is validated here against the shared schemas, so upper layers only ever see
 * typed data.
 */

export class ApiError extends Error {
  constructor(readonly status: number) {
    super(`API responded ${status}`)
  }
}

function apiUrl(path: string) {
  return new URL(path, globalThis.location.href)
}

export async function fetchPublicConfig(signal?: AbortSignal): Promise<PublicConfig> {
  const response = await fetch(apiUrl('/api/config'), { signal })
  if (!response.ok) throw new ApiError(response.status)
  return PublicConfig.parse(await response.json())
}

export async function createResearch(
  request: CreateResearchRequest,
): Promise<CreateResearchResponse> {
  const response = await fetch(apiUrl('/api/research'), {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(request),
  })
  if (!response.ok) throw new ApiError(response.status)
  return CreateResearchResponse.parse(await response.json())
}

/**
 * Follows a Research's event stream (SSE) until the server ends it. Messages
 * that break the shared `ResearchEvent` contract are dropped.
 */
export async function* streamResearchEvents(
  researchId: string,
  signal: AbortSignal,
): AsyncGenerator<ResearchEvent> {
  const response = await fetch(apiUrl(`/api/research/${encodeURIComponent(researchId)}/events`), {
    headers: { accept: 'text/event-stream' },
    signal,
  })
  if (!response.ok || !response.body) throw new ApiError(response.status)

  const reader = response.body
    .pipeThrough(new TextDecoderStream())
    .pipeThrough(new EventSourceParserStream())
    .getReader()
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) return
      const event = parseResearchEvent(value.data)
      if (event) yield event
    }
  } finally {
    reader.releaseLock()
  }
}

function parseResearchEvent(data: string): ResearchEvent | undefined {
  let json: unknown
  try {
    json = JSON.parse(data)
  } catch {
    console.warn('Dropped a Research event that is not JSON', data)
    return undefined
  }
  const parsed = ResearchEvent.safeParse(json)
  if (!parsed.success) {
    console.warn('Dropped a Research event that breaks the contract', json, parsed.error)
    return undefined
  }
  return parsed.data
}
