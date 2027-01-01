import { describe, expect } from 'vitest'
import { diaryEntries } from '@/shared/schemas/diary/diaryEntries'
import { linesOf } from '../../../plugins/builders/diaryLines'
import { planned } from '../../../plugins/builders/planned'
import { it } from '../../../plugins/onPages'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('what is not in any table', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('logs numbers without a food, and works the calories out only when all three are known', async ({ app, page }) => {
    await planned(app)
    await page.open('/')
    await page.tap('Add to Lunch')
    await page.tap('Quick entry')
    await page.tap('Add to Lunch')
    expect(await linesOf(app), 'nothing is typed yet').toEqual([])
    await page.type('Protein, g', '10')
    await page.type('Carbs, g', '20')
    await page.type('Fat, g', '5')
    await page.tap('Add to Lunch')
    expect(page.row('Quick entry'), '10 and 20 grams by 4, 5 by 9').toBe('~165')
    expect(page.text()).toContain('Quick entry Added to Lunch Undo')

    await page.tap('Add to Lunch')
    await page.tap('Quick entry')
    await page.type('Name', 'Cake at work')
    await page.type('Energy, kcal', '300')
    await page.type('Fat, g', '12')
    await page.tap('Add to Lunch')
    expect(await linesOf(app), 'what is typed goes before what is worked out').toEqual([
      'lunch: Quick entry 1 serving, 165',
      'lunch: Cake at work 1 serving, 300',
    ])
    expect(page.text(), 'and what is left out is not zero').toContain('Carbs at least 20 g Fat 17 g')

    await page.swipe('Cake at work', -100)
    expect(page.text()).toContain('165 kcal eaten')
    await page.tap('Undo')
    expect(page.text(), 'with every number it had').toContain(
      '465 kcal eaten Protein at least 10 g Carbs at least 20 g Fat 17 g',
    )
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes kilojoules from whoever counts in them', async ({ app, page }) => {
    await planned(app, { energyUnit: 'kj' })
    await page.open('/add?meal=dinner')
    await page.tap('Quick entry')
    await page.type('Energy, kJ', '1000')
    await page.tap('Add to Dinner')
    expect(await linesOf(app)).toEqual([expect.stringMatching(/^dinner: Quick entry 1 serving, 239\.0/)])
    expect(page.row('Quick entry')).toBe('~1,000')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('offers what a meal usually has once it was eaten on three days', async ({ app, page }) => {
    await planned(app)
    for (const [day, energy] of [
      [25, 400],
      [26, 500],
      [27, 600],
    ] as const)
      await app.ask(diaryEntries.add, {
        body: {
          date: `2026-12-${day}`,
          mealSlot: 'lunch',
          amount: 1,
          unit: 'serving',
          sourceKind: 'custom',
          custom: { name: 'Canteen', nutrients: { energy } },
        },
      })
    await page.open('/add?meal=lunch')
    await page.tap('Quick entry')
    await page.tap(/^Average, ~500/)
    expect(page.row('Lunch, average')).toBe('1 × portion ~500')
  })
})
