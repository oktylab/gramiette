import { describe, expect } from 'vitest'
import { addDays } from '@/shared/utils/days'
import { linesOf } from '../../../plugins/builders/diaryLines'
import { plain } from '../../../plugins/builders/foods'
import { ateOn } from '../../../plugins/builders/nutrientDays'
import { newcomer } from '../../../plugins/builders/planned'
import { TODAY } from '../../../plugins/clock'
import { it as base } from '../../../plugins/onPages'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('twoWeeks', ({ app }) => async (): Promise<void> => {
    await newcomer(app)
    const main = { energy: 2000, protein: 80, vitamin_c: 190, calcium: 380, iron: 14 }
    const day = { ...main, sodium: 3000, caffeine: 80, magnesium: 200, zinc: 3 }
    for (let back = 1; back <= 14; back++) await ateOn(app, addDays(TODAY, -back), day)
  })
  .extend('shelf', ({ app }) => async (): Promise<void> => {
    await newcomer(app)
    const foods = [
      ['Liver', 'meat', 130, 18],
      ['Cashews', 'nuts', 553, 6.7],
      ['Oats', 'grains', 380, 4.4],
      ['Lentils', 'legumes', 116, 3.3],
      ['Spinach', 'vegetables', 23, 2.7],
      ['Beef', 'meat', 250, 2.6],
    ] as const
    for (const [name, category, energy, iron] of foods)
      await app.stored(plain(name, name, energy, { category, nutrients: { energy, iron } }))
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the nutrients', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('of somebody new are what a day needs, until enough days are full', async ({ app, page }) => {
    await newcomer(app)
    await page.open('/nutrients')
    expect(page.text()).toMatch(/^Nutrients Full days 0 of 1 What a day needs 26 Vitamin A 650 µg Vitamin C 95 mg/)
    expect(page.text(), 'whose stage of life is not said').toContain('Caffeine 400 mg Finish your profile')
    await page.open('/nutrients/iron')
    expect(page.text()).toContain('Iron Daily target 16 mg 0 of 7 full days so far Upper level 40 mg Read more')
    await page.open('/nutrients/sodium')
    expect(page.text(), 'which is a limit').toContain('Sodium Limit 2,000 mg')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are told by what is low, too much or covered', async ({ page, twoWeeks }) => {
    await twoWeeks()
    await page.open('/progress')
    expect(page.text()).toContain('Nutrients 2 are low')
    await page.tap(/^Nutrients/)
    expect(page.text()).toMatch(
      new RegExp(
        [
          '^Nutrients Everything Low Calcium Lentil bowl 380 of 950 mg Zinc Lentil bowl 3 of 9.3 mg',
          'Above the limit Sodium 3,000 of 2,000 mg',
          'Under the target Iron 14 of 16 mg Magnesium 200 of 300 mg',
          'Covered 1 Vitamin C 190 of 95 mg Not above the limit 1 Caffeine 80 of 400 mg',
          'Not enough data 19 Vitamin A 650 µg',
        ].join(' '),
      ),
    )
    await page.tap(/^Sodium/)
    expect(page.text()).toMatch(
      /^Sodium Everything Average a day 3,000 mg Limit 2,000 mg Sodium Date Sodium Mon 14 Dec/,
    )
    expect(page.text(), 'nobody looks for more of it').not.toContain('From your food')
    await page.open('/nutrients?date=2026-12-20')
    expect(page.text()).toMatch(/^Nutrients 20 Dec Low Calcium/)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('have a page each, and a target of their own', async ({ page, twoWeeks }) => {
    await twoWeeks()
    await page.open('/nutrients')
    await page.tap(/^Iron/)
    expect(page.text()).toMatch(/^Iron Everything Average a day 14 mg of 16 mg Iron Date Iron Mon 14 Dec 14 mg/)
    expect(page.text()).toContain('From your food Lentil bowl Eaten 14 times 14 mg')
    await page.tap('Own target')
    expect(page.has('Reset'), 'nothing of their own yet').toBe(false)
    await page.type('Own target', '14')
    await page.tap('Save')
    expect(page.text()).toContain('Average a day 14 mg of 14 mg, your target')
    await page.tap('Nutrients')
    expect(page.text()).toContain('Covered 2 Vitamin C 190 of 95 mg Iron 14 of 14 mg')
    await page.tap(/^Covered/)
    await page.tap(/^Iron/)
    await page.tap('Own target')
    await page.tap('Reset')
    expect(page.text()).toContain('Average a day 14 mg of 16 mg Iron')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('say which foods are rich in them, by weight or by calories, and log one', async ({ app, page, shelf }) => {
    await shelf()
    await page.open('/nutrients/iron')
    const five = 'Liver 18 mg Cashews 6.7 mg Oats 4.4 mg Lentils 3.3 mg Spinach 2.7 mg'
    expect(page.text()).toMatch(new RegExp(`Rich in it 100 g 100 kcal ${five} Show all$`))
    await page.tap('Show all')
    expect(page.text()).toMatch(/Spinach 2.7 mg Beef 2.6 mg$/)
    await page.tap('100 kcal')
    expect(page.text()).toMatch(/Liver 14 mg Spinach 12 mg Lentils 2.8 mg Cashews 1.2 mg Oats 1.2 mg Beef 1 mg$/)
    await page.tap(/^Spinach/)
    expect(page.sheet()).toContain('Iron 2.7 mg 17 %')
    await page.tap('Add')
    expect(await linesOf(app)).toEqual(['lunch: Spinach 100 g, 23'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('have a plus where not every food says them', async ({ app, page }) => {
    await newcomer(app)
    await ateOn(app, '2026-12-27', { energy: 500, iron: 5 })
    await ateOn(app, '2026-12-27', { energy: 1500 }, 'Soup')
    await page.open('/nutrients/iron')
    expect(page.text()).toContain('Average a day at least 5 mg')
    expect(page.text()).toContain('Sun 27 Dec 5+ mg')
  })
})
