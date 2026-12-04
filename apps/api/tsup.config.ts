import { defineConfig } from 'tsup'

export default defineConfig({
  entry: ['src/main.ts'],
  format: 'esm',
  platform: 'node',
  target: 'node24',
  clean: true,
  // One self-contained file: the runtime image needs no node_modules.
  noExternal: [/.*/],
})
