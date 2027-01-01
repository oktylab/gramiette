import { describe, expect } from 'vitest'
import { targets } from '@/shared/schemas/energy/targets'
import { ateOn } from '../../../plugins/builders/nutrientDays'
import { newcomer } from '../../../plugins/builders/planned'
import { TODAY } from '../../../plugins/clock'
import { it as base } from '../../../plugins/onPages'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend('ate', ({ app }) => async (days: Record<string, number>): Promise<void> => {
  await newcomer(app)
  for (const [date, energy] of Object.entries(days)) await ateOn(app, date, { energy, saturated_fat: 5 })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the calories of a day', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are those that are left, and those that were missing once the day is over', async ({ app, ate, page }) => {
    await ate({ [TODAY]: 1200, '2026-12-26': 1200, '2026-12-24': 2300, '2026-12-22': 1950, '2026-12-20': 2050 })
    const day = { energy: 2000, saturatedFat: 20 }
    await app.ask(targets.save, { params: { date: '2026-12-01' }, body: { targets: day } })
    const says = {
      [TODAY]: '800 kcal left',
      '2026-12-26': '800 kcal under',
      '2026-12-24': '300 kcal over',
      '2026-12-22': 'On target',
      '2026-12-20': 'On target',
    }
    for (const [date, words] of Object.entries(says)) {
      await page.open(`/?date=${date}`)
      expect.soft(page.text(), date).toContain(`Day details ${words}`)
    }
    await page.tap('Day details')
    expect(page.sheet()).toContain('Saturated fat 5 g of 20 g')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are those that were eaten while there is no target', async ({ ate, page }) => {
    await ate({ [TODAY]: 1200 })
    await page.open('/')
    expect(page.text()).toContain('1,200 kcal eaten')
  })
})
