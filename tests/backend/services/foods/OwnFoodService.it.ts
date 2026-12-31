import { barcodes } from '@/shared/schemas/foods/barcodes'
import { foods, type OwnFoodInput } from '@/shared/schemas/foods/foods'
import { plain } from '../../../plugins/builders/foods'
import { it as base } from '../../../plugins/it'
import { network } from '../../../plugins/stubs/network'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const it = base
  .extend('code', '9780201379624')
  .extend('syrup', ({ app, code }) =>
    app.stored(plain(code, 'Syrup', 270, { source: 'off', barcode: code, barcodeAliases: [code] })),
  )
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
