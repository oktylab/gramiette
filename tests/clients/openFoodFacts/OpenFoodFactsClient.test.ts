import { describe, expect, it, vi } from 'vitest'
import { OpenFoodFactsClient } from '@/clients/openFoodFacts/OpenFoodFactsClient'
import { recordedPowder } from '../../builders/offProducts'
import { type Answer, type Asked, network } from '../../stubs/network'

const FLAKES = '26019178'
const server = (then: Answer, more: Record<string, Answer> = {}): Asked[] => network({ ...more, '/product/': then })

describe('OpenFoodFactsClient', () => {
  it('asks for the newer format, and says nothing about the person', async () => {
    const asked = server({ body: { code: FLAKES, product: recordedPowder(FLAKES) } })
    expect((await new OpenFoodFactsClient().product(FLAKES))?.nutrients.energy).toBe(349)
    expect(asked).toHaveLength(1)
    expect(asked[0]?.url).toContain('/api/v3.5/product/26019178.json?fields=')
  })

  it('falls back to the old format when the newer one breaks, marked as prepared', async () => {
    const old = { code: FLAKES, product_name: 'Purée', nutriments: { 'energy-kj_prepared_100g': 400 } }
    const asked = server({ body: { status: 1, product: old } }, { 'v3.5': { status: 503 } })
    expect((await new OpenFoodFactsClient().product(FLAKES))?.qualityFlags).toEqual(['prepared'])
    expect(asked.map(({ url }) => /api\/([^/]+)/.exec(url)?.[1])).toEqual(['v3.5', 'v2'])
  })

  it('asks once for a product it does not know, and again after ten minutes', async () => {
    const asked = server({ status: 404 })
    const client = new OpenFoodFactsClient()
    expect(await client.product(FLAKES)).toBeNull()
    expect(await client.product(FLAKES)).toBeNull()
    expect(asked).toHaveLength(1)
    const later = Date.now() + 10 * 60_000
    vi.spyOn(Date, 'now').mockReturnValue(later)
    expect(await client.product(FLAKES)).toBeNull()
    expect(asked).toHaveLength(2)
    vi.restoreAllMocks()
  })

  it('refuses the sixteenth product of a minute instead of asking', async () => {
    const asked = server({ status: 404 })
    const client = new OpenFoodFactsClient()
    for (let i = 0; i < 15; i++) await client.product(`${i}`)
    await expect(client.product('15')).rejects.toMatchObject({ kind: 'rate_limited' })
    expect(asked).toHaveLength(15)
  })
})
