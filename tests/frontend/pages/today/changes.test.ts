import { describe, expect } from 'vitest'
import { targets } from '@/shared/schemas/energy/targets'
import { TODAY } from '../../../plugins/clock'
import { logged } from '../../../plugins/builders/diaryLines'
import { plain } from '../../../plugins/builders/foods'
import { planned } from '../../../plugins/builders/planned'
import { it } from '../../../plugins/onPages'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('a change and the other pages', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('shows on every page that was open before what was changed on another', async ({ app, page }) => {
    await planned(app)
    await app.ask(targets.save, {
      params: { date: TODAY },
      body: { targets: { energy: 2000, protein: 100, carbohydrate: 250, fat: 60 }, source: 'manual' },
    })
    const stew = await app.stored(plain('stew', 'Stew', 500, { nutrients: { energy: 500, iron: 3 } }))
    await logged(app, stew, 100)
    for (const address of ['library', 'nutrients?date=2026-12-28', 'progress', 'settings/plan', 'settings/meals', ''])
      await page.open(`/${address}`)

    await page.open('/')
    await page.swipe('Stew', 100)
    expect(page.text()).toContain('1,000 kcal left')
    await page.open('/nutrients?date=2026-12-28')
    expect(page.text()).toContain('Iron 6 of 16 mg')

    await page.open('/')
    await page.tap('Log weight')
    await page.type('Weight', '68.2')
    await page.tap('Save')
    await page.open('/progress')
    expect(page.text()).toContain('68.2 kg')

    await page.open('/settings/meals')
    await page.tap('Lunch')
    await page.type('Name', 'Big lunch')
    await page.tap('Done')
    await page.open('/')
    expect(page.text()).toContain('Big lunch 1,000 Stew')

    await page.open('/settings/plan')
    await page.tap('Energy')
    await page.tap('My own')
    await page.type('Energy', '1700')
    await page.tap('Done')
    await page.tap('Save')
    await page.open('/')
    expect(page.text()).toContain('700 kcal left')
  })
})
