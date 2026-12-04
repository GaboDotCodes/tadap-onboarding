import { defineConfig, devices } from '@playwright/test'

/**
 * E2E over the full stack. With E2E_BASE_URL set (CI runs it against
 * `docker compose`), it tests whatever is listening there; otherwise it starts
 * the API and the web dev server itself, on ports of its own.
 */
const E2E_API_PORT = 3101
const E2E_WEB_PORT = 5174
const baseURL = process.env.E2E_BASE_URL ?? `http://localhost:${E2E_WEB_PORT}`

export default defineConfig({
  testDir: './e2e',
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL, trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : [
        {
          command: 'pnpm --filter @tadap/api exec tsx src/main.ts',
          env: { PORT: String(E2E_API_PORT) },
          url: `http://localhost:${E2E_API_PORT}/api/health`,
        },
        {
          command: `pnpm --filter @tadap/web exec vite --port ${E2E_WEB_PORT} --strictPort`,
          env: { API_URL: `http://localhost:${E2E_API_PORT}` },
          url: baseURL,
        },
      ],
})
