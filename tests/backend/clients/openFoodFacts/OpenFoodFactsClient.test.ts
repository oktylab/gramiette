import { describe, expect, it as base, vi } from 'vitest'
import { OpenFoodFactsClient } from '@/backend/clients/openFoodFacts/OpenFoodFactsClient'
import { recordedPowder } from '../../../plugins/builders/offProducts'
import { network } from '../../../plugins/stubs/network'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend('flakes', '26019178')

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('product', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('asks for the newer format, and says nothing about the person', async ({ flakes }) => {
    const asked = network({ '/product/': { body: { code: flakes, product: recordedPowder(flakes) } } })
    expect((await new OpenFoodFactsClient().product(flakes))?.nutrients.energy).toBe(349)
    expect(asked).toHaveLength(1)
    expect(asked[0]?.url).toContain('/api/v3.5/product/26019178.json?fields=')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('falls back to the old format when the newer one breaks, marked as prepared', async ({ flakes }) => {
    const old = { code: flakes, product_name: 'Purée', nutriments: { 'energy-kj_prepared_100g': 400 } }
    const asked = network({ 'v3.5': { status: 503 }, '/product/': { body: { status: 1, product: old } } })
    expect((await new OpenFoodFactsClient().product(flakes))?.qualityFlags).toEqual(['prepared'])
    expect(asked.map(({ url }) => /api\/([^/]+)/.exec(url)?.[1])).toEqual(['v3.5', 'v2'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('asks once for a product it does not know, and again after ten minutes', async ({ flakes }) => {
    vi.useFakeTimers({ toFake: ['Date'] })
    const asked = network({ '/product/': { status: 404 } })
    const client = new OpenFoodFactsClient()
    expect(await client.product(flakes)).toBeNull()
    expect(await client.product(flakes)).toBeNull()
    expect(asked).toHaveLength(1)
    vi.advanceTimersByTime(10 * 60_000)
    expect(await client.product(flakes)).toBeNull()
    expect(asked).toHaveLength(2)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('refuses the sixteenth product of a minute instead of asking', async () => {
    const asked = network({ '/product/': { status: 404 } })
    const client = new OpenFoodFactsClient()
    for (let i = 0; i < 15; i++) await client.product(`${i}`)
    await expect(client.product('15')).rejects.toMatchObject({ kind: 'rate_limited' })
    expect(asked).toHaveLength(15)
  })
})
