import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { supplementLabels } from '@/contracts/supplementLabels'
import { supplements } from '@/contracts/supplements'
import { type Answer, network } from '../../stubs/network'
import { openApp } from '../../support/openApp'

const NIH = 'api.ods.od.nih.gov'
const OMEGA: unknown = JSON.parse(
  readFileSync(new URL('../../../src/data/foods/dsld/178317.json', import.meta.url), 'utf8'),
)

describe('SupplementLabelService', () => {
  const app = openApp()
  afterEach(() => vi.restoreAllMocks())

  describe('searching', () => {
    it('shows whose label it is and whether the product is still sold', async () => {
      const told = { brandName: 'Spring Valley', fullName: 'Omega-3 Fish Oil', offMarket: 1 }
      const asked = network({ [NIH]: { body: { hits: [{ _id: 178317, _source: told }] } } })
      const { items } = await app.ask(supplementLabels.list, { query: { q: 'omega 3' } })
      expect(items).toEqual([{ id: '178317', brand: 'Spring Valley', name: 'Omega-3 Fish Oil', offMarket: true }])
      expect(asked.map(({ url }) => new URL(url).searchParams.get('q'))).toEqual(['omega 3'])
    })

    it('takes one letter for no question, and sends nothing', async () => {
      const asked = network({})
      expect(await app.refusal(supplementLabels.list, { query: { q: 'o' } })).toBe('invalid_input')
      expect(asked).toEqual([])
    })

    it.each<[Answer, string]>([
      ['offline', 'provider_network'],
      [{ status: 503 }, 'provider_http'],
      [{ body: { nothing: true } }, 'provider_invalid_response'],
    ])('says it as it is: %j', async (answer, code) => {
      network({ [NIH]: answer })
      expect(await app.refusal(supplementLabels.list, { query: { q: 'omega' } })).toBe(code)
    })

    it('does not wait for ever', async () => {
      vi.spyOn(AbortSignal, 'timeout').mockImplementation(() =>
        AbortSignal.abort(new DOMException('timed out', 'TimeoutError')),
      )
      network({ [NIH]: {} })
      expect(await app.refusal(supplementLabels.list, { query: { q: 'omega' } })).toBe('provider_timeout')
    })
  })

  describe('taking a label', () => {
    it('puts it into the catalogue, once', async () => {
      network({ '/label/178317': { body: OMEGA } })
      const params = { labelId: '178317' }
      const { supplement } = await app.ask(supplementLabels.save, { params })
      expect(supplement).toMatchObject({ name: 'Omega-3 Fish Oil', brand: 'Spring Valley', source: 'dsld' })
      expect(supplement.ingredients.length).toBeGreaterThan(0)

      expect((await app.ask(supplementLabels.save, { params })).supplement.id).toBe(supplement.id)
      expect((await app.ask(supplements.list, { query: { q: 'omega' } })).items).toHaveLength(1)
    })

    it('does not find an unknown one, and does not even ask for a made-up number', async () => {
      const asked = network({ '/label/': { status: 404 } })
      for (const labelId of ['999999999', '../../etc'])
        expect(await app.refusal(supplementLabels.save, { params: { labelId } })).toBe('not_found')
      expect(asked).toHaveLength(1)
    })
  })
})
