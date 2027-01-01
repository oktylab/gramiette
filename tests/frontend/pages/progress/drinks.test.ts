import { describe, expect } from 'vitest'
import { diaryEntries } from '@/shared/schemas/diary/diaryEntries'
import { profile } from '@/shared/schemas/profile/profile'
import { plain } from '../../../plugins/builders/foods'
import { ateOn } from '../../../plugins/builders/nutrientDays'
import { it as base } from '../../../plugins/onPages'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend('drank', { auto: true }, async ({ app }) => {
  await app.ask(profile.change, { body: { settings: { onboarded: true } } })
  const foodId = await app.stored(plain('w', 'Water', 0, { basisUnit: 'ml' }))
  const drink = { mealSlot: 'drinks', foodId, unit: 'ml' }
  await app.ask(diaryEntries.add, { body: { ...drink, date: '2026-12-24', amount: 1500 } })
  await app.ask(diaryEntries.add, { body: { ...drink, date: '2026-12-25', amount: 2500 } })
  await app.ask(diaryEntries.add, { body: { ...drink, date: '2026-12-27', amount: 900 } })
  await ateOn(app, '2026-12-24', { energy: 200, caffeine: 40 })
  await ateOn(app, '2026-12-25', { energy: 200, caffeine: 95 })
  await ateOn(app, '2026-12-26', { energy: 200 })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the drinks', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are an average day of water, caffeine and alcohol, each only where there was some', async ({ page }) => {
    await page.open('/progress/drinks')
    expect(page.text(), 'a day that was logged without a drink counts').toContain(
      'Drinks Water 1.2 l a day Water Date Water Thu 24 Dec 1.5 l Fri 25 Dec 2.5 l Sat 26 Dec 0 l Sun 27 Dec 0.9 l',
    )
    expect(page.text()).toContain('Caffeine 34 mg a day Caffeine Date Caffeine Thu 24 Dec 40 mg Fri 25 Dec 95 mg')
    expect(page.text()).not.toContain('Alcohol')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are in fluid ounces for who measures in them', async ({ app, page }) => {
    await app.ask(profile.change, { body: { unitSystem: 'imperial' } })
    await ateOn(app, '2026-12-25', { energy: 100, alcohol: 14 })
    await page.open('/progress/drinks')
    expect(page.text()).toContain('Water 41 fl oz a day Water Date Water Thu 24 Dec 51 fl oz Fri 25 Dec 85 fl oz')
    expect(page.text()).toContain('Alcohol 4 g a day Alcohol Date Alcohol Thu 24 Dec 0 g Fri 25 Dec 14 g')
  })
})
