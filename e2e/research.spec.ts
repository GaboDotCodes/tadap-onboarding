import { expect, test } from '@playwright/test'

test('a Lead submits their Business and sees a Finding arrive live', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText(/para Dapta — no afiliado/)).toBeVisible()

  await page.getByLabel(/web o usuario de tu negocio/i).fill('dapta.ai')
  await page.getByRole('button', { name: /investigar/i }).click()

  await expect(page.getByText(/empecé a investigar dapta\.ai/)).toBeVisible()
  await expect(page.getByText(/para Dapta — no afiliado/)).toBeVisible()
})
