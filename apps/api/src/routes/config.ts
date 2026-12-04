import { Hono } from 'hono'
import type { PublicConfig } from '@tadap/schemas'

export function configRoutes(config: PublicConfig) {
  return new Hono().get('/', (c) => c.json(config))
}
