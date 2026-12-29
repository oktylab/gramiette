import { barcodes } from '@/contracts/barcodes'
import { foods, type OwnFoodInput } from '@/contracts/foods'
import { plain } from '../builders/foods'
import { it as base } from '../it'
import { stored } from '../person'
import { network } from '../stubs/network'

/**
 * `code`: a barcode; `syrup`: the id of the product in the catalogue that has it; `typed(more)`: a food as the form sends
 * it; `found(query)`: the names a search lists; `scanned(code)`: the id of the food a scan finds on the phone
 */
export const it = base
  .extend('code', '9780201379624')
  .extend('syrup', async ({ app: _app, code }) => {
    const [id = ''] = await stored(plain(code, 'Syrup', 270, { source: 'off', barcode: code, barcodeAliases: [code] }))
    return id
  })
  .extend('typed', () => (more: Partial<OwnFoodInput> = {}): OwnFoodInput => ({
    name: 'Carrot muffin',
    basisUnit: 'g',
    nutrients: { energy: 320, protein: 6 },
    servings: [],
    ...more,
  }))
  .extend('found', ({ app }) => async (query: Record<string, string>) => {
    const { items } = await app.ask(foods.list, { query })
    return items.map(({ name }) => name)
  })
  .extend('scanned', ({ app }) => async (code: string) => {
    network({ '/product/': { status: 404 } })
    const answer = await app.ask(barcodes.get, { params: { code }, query: {} })
    return answer.status === 'found' ? answer.food.id : undefined
  })
