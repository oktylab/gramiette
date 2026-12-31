import { expect } from 'vitest'
import { diaryEntries } from '@/shared/schemas/diary/diaryEntries'
import { planned } from '../../../plugins/builders/planned'
import { plain, EGG } from '../../../plugins/builders/foods'
import { it } from '../../../plugins/onPages'
import { TODAY } from '../../../plugins/clock'

it('probe', async ({ app, page }) => {
  await planned(app)
  const say = (what: string) => console.log(`## ${what}\n${page.text()}`)
  const oats = await app.stored(plain('o', 'Oats', 380, { nutrients: { energy: 380, protein: 13, carbohydrate: 60, fat: 7 }, servings: [{ id: 'p1', label: '1 cup', quantity: 80, unit: 'g' }] }))
  await app.stored(EGG)
  await page.open('/')
  say('today')
  await page.tap('Add to Breakfast')
  say('add')
  await page.tap('Search foods').catch((e) => console.log(String(e)))
  await page.type('Search foods', 'oat').catch((e) => console.log(String(e)))
  say('search')
  await page.tap(/^Oats/).catch((e) => console.log(String(e)))
  say('sheet')
  await page.tap('no such')
  expect(oats).toBe('')
})
