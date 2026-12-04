import { screen, waitFor } from '@testing-library/vue'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
import { researchCreated, researchStream, server } from './msw.ts'
import { renderApp } from './support.ts'

const finding = {
  type: 'finding',
  finding: {
    text: 'Encontré tu web: dapta.ai',
    kind: 'website',
    source: { label: 'dapta.ai', url: 'https://dapta.ai' },
  },
}

async function submitBusiness(business: string) {
  await userEvent.type(screen.getByLabelText(/web o usuario de tu negocio/i), business)
  await userEvent.click(screen.getByRole('button', { name: /investigar/i }))
}

describe('Landing → Research', () => {
  test('submitting a Business shows the Findings that arrive over the stream', async () => {
    server.use(researchCreated('r-1'), researchStream('r-1', [finding]))
    await renderApp('/')

    await submitBusiness('dapta.ai')

    expect(await screen.findByText('Encontré tu web: dapta.ai')).toBeTruthy()
  })

  test('PostHog hears about the landing view and the submitted Business', async () => {
    server.use(researchCreated('r-1'), researchStream('r-1', [finding]))
    const { analyticsEvents } = await renderApp('/')

    await submitBusiness('dapta.ai')

    await waitFor(() => expect(analyticsEvents).toEqual(['landing_viewed', 'business_submitted']))
  })

  test('events that break the shared contract are not shown', async () => {
    const broken = { type: 'finding', finding: { text: 'Hallazgo roto' } }
    server.use(researchCreated('r-1'), researchStream('r-1', [broken, finding]))
    await renderApp('/')

    await submitBusiness('dapta.ai')

    await screen.findByText('Encontré tu web: dapta.ai')
    expect(screen.queryByText('Hallazgo roto')).toBeNull()
  })

  test('the not-affiliated notice is visible on every screen', async () => {
    server.use(researchCreated('r-1'), researchStream('r-1', [finding]))
    await renderApp('/')
    expect(screen.getByText(/para Dapta — no afiliado/)).toBeTruthy()

    await submitBusiness('dapta.ai')

    await screen.findByText('Encontré tu web: dapta.ai')
    expect(screen.getByText(/para Dapta — no afiliado/)).toBeTruthy()
  })
})
