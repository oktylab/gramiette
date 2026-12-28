import { expect, it } from 'vitest'
import { foods } from '@/contracts/foods'
import { profile } from '@/contracts/profile'
import { plain } from '../../builders/foods'
import { openApp } from '../../support/openApp'
import { eaten, stored } from '../../support/person'

const app = openApp()

it('a French user logs the French name; the food keeps its own', async () => {
  await app.ask(profile.change, { body: { locale: 'fr' } })
  const [id = ''] = await stored(plain('100', 'Chicken breast, raw', 110, { names: { fr: 'Poulet, blanc, cru' } }))
  expect((await eaten(id)).name).toBe('Poulet, blanc, cru')
  expect((await app.ask(foods.get, { params: { id } })).food.name).toBe('Chicken breast, raw')
})
