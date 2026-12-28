import { expect, describe, it } from 'vitest'
import { supplements } from '@/contracts/supplements'
import { openScope } from '@/entrypoints/api/database'
import { SupplementService } from '@/services/supplements/SupplementService'
import { shippedLabel, typedIn } from '../../builders/supplements'
import { openApp } from '../../support/openApp'

const WHEY = '258811'
const VITAMIN_D = '62813'
const MAGNESIUM = '204235'

async function shipped(...ids: string[]): Promise<string[]> {
  const service = (await openScope()).use(SupplementService)
  const saved: string[] = []
  for (const id of ids) saved.push(await service.save(shippedLabel(id)))
  return saved
}

describe('SupplementService', () => {
  const app = openApp()

  it('finds a product of the catalogue by its words and by its barcode', async () => {
    const [whey, magnesium = ''] = await shipped(WHEY, MAGNESIUM)
    const { items, hasMore } = await app.ask(supplements.list, { query: { q: 'whey' } })
    expect([items[0]?.id, hasMore]).toEqual([whey, false])
    expect(items[0]?.ingredients.find(({ name }) => name === 'Protein')?.elementalAmount).toBe(20)

    const { supplement } = await app.ask(supplements.get, { params: { id: magnesium } })
    const found = await app.ask(supplements.byBarcode, { params: { code: supplement.barcode ?? '' } })
    expect(found).toEqual({ status: 'found', supplement })
  })

  it('says whether there are more, and shows them page by page', async () => {
    await shipped(WHEY, VITAMIN_D, MAGNESIUM)
    const pageOf = (page: number): Promise<{ items: { name: string }[]; hasMore: boolean }> =>
      app.ask(supplements.list, { query: { pageSize: 2, page } })
    const first = await pageOf(1)
    const second = await pageOf(2)
    expect([first.items.length, first.hasMore, second.items.length, second.hasMore]).toEqual([2, true, 1, false])
    expect(new Set([...first.items, ...second.items].map(({ name }) => name)).size).toBe(3)
  })

  it('refuses an unknown barcode the way every address does, and one that cannot be read', async () => {
    expect(await app.refusal(supplements.byBarcode, { params: { code: '4006381333932' } })).toBe('invalid_barcode')
    expect(await app.refusal(supplements.byBarcode, { params: { code: '4006381333948' } })).toBe('not_found')
  })

  it('refuses an id that is not there or is none', async () => {
    for (const id of [crypto.randomUUID(), 'x'])
      expect(await app.refusal(supplements.get, { params: { id } })).toBe('not_found')
  })

  it('works out vitamin D from IU, the only ones that do not depend on the form, and marks it', async () => {
    const [id = ''] = await shipped(VITAMIN_D)
    const { supplement } = await app.ask(supplements.get, { params: { id } })
    expect(supplement.ingredients.find(({ nutrientCode }) => nutrientCode === 'vitamin_d')).toMatchObject({
      amount: 2000,
      unit: 'IU',
      elementalAmount: 50,
      elementalSource: 'calculated',
    })
  })

  it('takes a label again without a second product', async () => {
    const [first] = await shipped(WHEY)
    const [again = ''] = await shipped(WHEY)
    expect(again).toBe(first)
    const { supplement } = await app.ask(supplements.get, { params: { id: again } })
    expect(supplement.ingredients).toHaveLength(shippedLabel(WHEY).ingredients.length)
  })

  it('changes and deletes nothing of the catalogue', async () => {
    const [id = ''] = await shipped(WHEY)
    expect(await app.refusal(supplements.update, { params: { id }, body: typedIn('x', []) })).toBe('forbidden')
    expect(await app.refusal(supplements.remove, { params: { id } })).toBe('forbidden')
  })

  it('names the chemical forms whose nutrient can be worked out', async () => {
    const { items } = await app.ask(supplements.compounds, {})
    // magnesium oxide, MgO: 24.305 of 40.304
    expect(items.find(({ formula }) => formula === 'MgO')?.fraction).toBeCloseTo(0.603, 3)
  })
})
