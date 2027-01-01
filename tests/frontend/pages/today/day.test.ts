import { describe, expect } from 'vitest'
import { NUTRIENT_CODES, type NutrientCode } from '@/shared/enums/nutrients'
import { days } from '@/shared/schemas/diary/days'
import { readings } from '@/shared/schemas/body/readings'
import { targets } from '@/shared/schemas/energy/targets'
import { TODAY } from '../../../plugins/clock'
import { linesOf, logged } from '../../../plugins/builders/diaryLines'
import { plain } from '../../../plugins/builders/foods'
import { planned } from '../../../plugins/builders/planned'
import { it } from '../../../plugins/onPages'
import { noRoomLeft } from '../../../plugins/phoneTrouble'
import { stubPhone } from '../../../plugins/stubs/phone'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('a day on Today', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps every word about a day, also when they are tapped at once, and shows its note', async ({ app, page }) => {
    await planned(app)
    await page.open('/')
    await page.tap('About this day')
    expect(page.has('Period')).toBe(true)
    await page.tap('Salty food', 'Alcohol', 'Travel', 'Sick')
    const said = async (): Promise<unknown> => (await app.ask(days.get, { params: { date: TODAY } })).item
    expect(await said()).toMatchObject({ tags: ['salty', 'alcohol', 'travel', 'sick'] })
    await page.tap('Alcohol')
    expect(page.isOn('Alcohol')).toBe(false)
    await page.tap('I fasted')
    await page.type('Day note', 'Long walk')
    await page.tap('Close')
    expect(await said()).toMatchObject({ tags: ['salty', 'travel', 'sick'], status: 'fast', note: 'Long walk' })
    expect(page.text()).toContain('Long walk')

    await page.tap('Long walk')
    expect(page.isOn('I fasted')).toBe(true)
    await noRoomLeft()
    await page.tap('Hard training')
    expect(page.isOn('Hard training'), 'what is not kept is not shown').toBe(false)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('opens and leaves a sheet with the keyboard alone, which stays inside it', async ({ app, page }) => {
    await planned(app, { sex: 'male' })
    await page.open('/')
    const at = (): string | null | undefined => document.activeElement?.getAttribute('aria-label')
    await page.press('About this day', 'Enter')
    expect(document.activeElement?.getAttribute('role')).toBe('dialog')
    const title = document.getElementById(document.activeElement?.getAttribute('aria-labelledby') ?? '')
    expect(title?.textContent, 'which a screen reader says').toBe('About this day')
    expect(page.sheet()).toMatch(/^About this day/)
    expect(page.has('Period'), 'which a man is not asked about').toBe(false)
    await page.press('Close', 'Shift>}{Tab}{/Shift')
    expect(at(), 'back from the first is the last').toBe('Day note')
    await page.press('Close', 'Escape')
    expect(page.sheet()).toBe('')
    expect(at(), 'where they were').toBe('About this day')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has at most thirty chosen nutrients in the details, each once and in the order of the person', async ({
    app,
    page,
  }) => {
    const more: NutrientCode[] = ['zinc', 'iron', 'iron', 'fibre', ...NUTRIENT_CODES]
    await planned(app, { settings: { overview: { more } } })
    const all = Object.fromEntries(NUTRIENT_CODES.map((code) => [code, 1]))
    await logged(app, await app.stored(plain('all', 'Everything', 1, { nutrients: all })), 100)
    await page.open('/')
    await page.tap('Day details')
    expect(page.sheet().replaceAll(/ 1 (g|mg|µg|kcal)/g, ',')).toBe(
      'Day details Fibre, Sugars, Saturated fat, Sodium, Zinc, Iron, Starch, Monounsaturated fat, ' +
        'Polyunsaturated fat, Trans fat, Omega-3 ALA, Omega-3 EPA, Omega-3 DHA, Cholesterol, Potassium, Calcium, ' +
        'Magnesium, Phosphorus, Copper, Manganese, Selenium, Iodine, Vitamin A, Vitamin B1, Vitamin B2, Niacin, ' +
        'Pantothenic acid, Energy, Protein, Carbs, Fat, Nutrients of this day',
    )
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('turns to the day before with a finger, where a meal can be added, and never to a day to come', async ({
    app,
    page,
  }) => {
    await planned(app)
    await page.open('/')
    await page.swipe('Add a drink', -200)
    expect(page.text(), 'tomorrow has nothing yet').toMatch(/^Today Monday 28 December/)
    await page.swipe('Add a drink', 200)
    expect(page.text()).toMatch(/^Yesterday Sunday 27 December/)
    await page.tap('Add', 'Quick entry')
    await page.type('Energy, kcal', '300')
    await page.tap(/^Add to/)
    expect(page.text(), 'what is added is of the day that is shown').toMatch(/^Yesterday .* 300 kcal eaten/)
    await page.swipe('Add a drink', -200)
    expect(page.text()).toMatch(/^Today Monday 28 December .* 0 kcal eaten/)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('shows today for a day that is no day or still to come, and calls the others by their name', async ({
    app,
    page,
  }) => {
    await planned(app)
    await page.open('/?date=2027-02-01')
    expect(page.text()).toMatch(/^Today Monday 28 December/)
    await page.open('/?date=2026-13-45')
    expect(page.text()).toMatch(/^Today Monday 28 December/)
    await page.open('/?date=2026-12-27')
    expect(page.text()).toMatch(/^Yesterday Sunday 27 December/)
    await page.tap('Saturday 26 December')
    expect(page.text()).toMatch(/^Saturday 26 December 2026/)
    expect(document.location.search).toBe('?date=2026-12-26')
    await page.tap('Today 28, Monday 28 December')
    expect(document.location.search).toBe('')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says what was eaten of the goal, then what is over, and has the rest in the details', async ({ app, page }) => {
    await planned(app)
    await app.ask(targets.save, {
      params: { date: TODAY },
      body: { targets: { energy: 2000, protein: 100, carbohydrate: 250, fat: 60, fibre: 30 }, source: 'manual' },
    })
    const stew = { energy: 1000, protein: 40, carbohydrate: 100, fat: 30, fibre: 10, sugars: 12, iron: 3 }
    const id = await app.stored(plain('stew', 'Stew', 0, { nutrients: stew }))
    await logged(app, id, 50, { mealSlot: 'breakfast' })
    await logged(app, id, 100)
    await page.open('/')
    expect(page.text()).toContain('500 kcal left')
    await page.tap('Day details')
    expect(page.sheet()).toContain(
      'Fibre 15 g of 30 g Sugars 18 g Iron 4.5 mg Energy 1,500 kcal of 2,000 kcal Protein 60 g of 100 g Carbs 150 g of 250 g Fat 45 g of 60 g',
    )
    expect(page.sheet()).toContain('Protein per meal Breakfast 20 g Lunch 40 g')
    expect(page.sheet(), 'nothing it knows nothing about').not.toContain('Sodium')
    await page.tap('Close')

    await page.open('/add?meal=dinner')
    expect(page.sheet()).toContain('500 kcal left')
    await page.tap('Stew')
    await page.type('Amount', '100')
    await page.tap('All nutrients')
    expect(page.sheet(), 'of the 2000 kcal of this day').toContain('Energy 1,000 kcal 50 %')
    expect(page.sheet(), 'and of the 16 mg somebody like her needs').toContain('Iron 3 mg 19 %')
    await page.tap('Back')
    await page.tap('Add Stew')
    expect(page.text()).toContain('500 kcal over')
    await page.open('/add?meal=dinner')
    expect(page.sheet()).toContain('500 kcal over')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is copied to the health of the phone as it stands, with the day before it', async ({ app, page }) => {
    const phone = stubPhone('Health')
    phone.stored.set('app-health', '1')
    await planned(app)
    const stew = await app.stored(plain('stew', 'Stew', 500, { nutrients: { energy: 500, protein: 20 } }))
    await logged(app, stew, 100)
    await logged(app, stew, 200, { date: '2026-12-27' })
    const copied = (): object[] =>
      phone.calls.filter(({ method }) => method === 'saveDay').map(({ options }) => options)
    await page.open('/')
    expect(copied()).toEqual([
      { date: TODAY, values: { energy: 500, protein: 20 } },
      { date: '2026-12-27', values: { energy: 1000, protein: 40 } },
    ])
    await page.swipe('Stew', 100)
    expect(copied().slice(2)).toEqual([{ date: TODAY, values: { energy: 1000, protein: 40 } }])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('pours glasses and other drinks, and counts the water of all and the calories of beer', async ({ app, page }) => {
    await planned(app)
    await page.open('/')
    await page.tap('Add a drink')
    await page.tap('Glass, 500 ml')
    expect(page.row('Drinks')).toBe('0.5 l')
    expect(page.text()).toContain('Water, 500 ml Added Undo')
    await page.tap('Undo')
    expect(page.row('Drinks')).toBe('0 l')

    await page.open('/?water=250')
    expect(document.location.search, 'a reload pours no second one').toBe('')
    expect(await linesOf(app)).toEqual(['drinks: Water 250 ml, 0'])
    await page.open('/?water=99999')
    expect(await linesOf(app)).toHaveLength(1)

    await page.open('/add')
    await page.tap('Drink')
    await page.tap('Beer')
    await page.type('Amount', '500')
    expect(page.sheet(), '3.9 g of alcohol in 100 ml').toContain('~215 kcal, alcohol 20 g')
    await page.tap('Add')
    expect(page.text()).toContain('215 kcal eaten')
    await page.tap('Drinks')
    expect(page.sheet()).toContain('Water 250 ml Beer 500 ml 215')
    await page.swipe('Water', -100)
    expect(await linesOf(app)).toEqual(['drinks: Beer 500 ml, 215'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes the weight of a day where the day stands', async ({ app, page }) => {
    await planned(app)
    await page.open('/?date=2026-12-26')
    await page.tap('Log weight')
    await page.type('Weight', '69.4')
    await page.tap('Save')
    expect(page.text()).toContain('Weight 69.4 kg')
    const { items } = await app.ask(readings.list, { query: { from: '2026-12-26', to: TODAY } })
    expect(items.map(({ date, value }) => `${date} ${value}`)).toContain('2026-12-26 69.4')
    await page.open('/progress')
    expect(page.text()).toContain('kg')
  })
})
