import { describe, expect } from 'vitest'
import { recipes } from '@/shared/schemas/foods/recipes'
import { linesOf, logged } from '../../../plugins/builders/diaryLines'
import { EGG, plain, record } from '../../../plugins/builders/foods'
import { planned } from '../../../plugins/builders/planned'
import { grams } from '../../../plugins/builders/recipes'
import { it as base } from '../../../plugins/onPages'
import { network } from '../../../plugins/stubs/network'
import { noRoomLeft } from '../../../plugins/phoneTrouble'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend('oats', async ({ app }) => {
  await planned(app)
  network({ openfoodfacts: 'offline' })
  return app.stored(plain('oats', 'Oats', 380, { nutrients: { energy: 380, protein: 13, carbohydrate: 60, fat: 7 } }))
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('what was eaten, on Today', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('logs a food, weighs it again, moves it to another meal and deletes it, and takes that back', async ({
    app,
    page,
    oats: _oats,
  }) => {
    await page.open('/add?meal=lunch&q=oats')
    await page.tap('Oats')
    await page.type('Amount', '40+20')
    expect(page.sheet()).toContain('228 kcal 7.8 g Protein 36 g Carbs 4.2 g Fat')
    await page.tap('Add to Lunch')
    expect(page.text()).toContain('228 kcal eaten Protein 8 g Carbs 36 g Fat 4 g')
    expect(page.text()).toContain('Lunch 228 Oats 60 g 228 Dinner')
    expect(page.text()).toContain('Oats Added to Lunch Undo')

    await page.tap('Oats')
    await page.type('Amount', '')
    await page.tap('Save')
    expect(await linesOf(app), 'no amount is no change').toEqual(['lunch: Oats 60 g, 228'])
    await page.type('Amount', '100')
    await page.tap('Lunch')
    await page.tap('Dinner')
    await page.tap('Save')
    expect(page.text()).toContain('380 kcal eaten')
    expect(page.text()).toContain('Lunch Dinner 380 Oats 100 g 380 Snacks')
    expect(await linesOf(app)).toEqual(['dinner: Oats 100 g, 380'])

    await page.tap('Oats')
    await page.type('Amount', '70')
    await page.tap('Day, Today')
    await page.tap('Sunday 27 December')
    expect(page.value('Amount'), 'another day changes nothing else').toBe('70')
    await page.tap('Save')
    expect(page.text()).toContain('0 kcal eaten Protein 0 g Carbs 0 g Fat 0 g Today 28')
    expect(await linesOf(app)).toEqual([])
    expect(await linesOf(app, '2026-12-27')).toEqual(['dinner: Oats 70 g, 266'])
    await page.open('/?date=2026-12-27')
    await page.tap('Oats')
    await page.tap('Day, Yesterday')
    await page.tap('Monday 28 December')
    await page.type('Amount', '100')
    await page.tap('Save')
    await page.open('/')

    await page.tap('Oats')
    await page.tap('More')
    await page.tap('Delete')
    expect(page.text()).toContain('0 kcal eaten Protein 0 g Carbs 0 g Fat 0 g Today 28')
    expect(page.text()).toContain('Oats Deleted Undo')
    expect(await linesOf(app)).toEqual([])
    await page.tap('Undo')
    expect(page.text()).toContain('Dinner 380 Oats 100 g 380')
    expect(await linesOf(app)).toEqual(['dinner: Oats 100 g, 380'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('copies an entry by a swipe to the right, deletes it by one to the left, and nothing by a short one', async ({
    app,
    page,
    oats,
  }) => {
    await logged(app, oats, 50)
    await logged(app, await app.stored(EGG), 2, { unit: 'serving:one' })
    await page.open('/')
    await page.swipe('Oats', -5)
    expect(page.sheet(), 'which is a tap').toContain('Oats')
    await page.tap('Close')
    expect(await linesOf(app)).toEqual(['lunch: Oats 50 g, 190', 'lunch: Egg 2 serving:one, 140'])

    await page.swipe('Egg', 100)
    expect(page.text()).toContain('470 kcal eaten')
    expect(await linesOf(app)).toEqual([
      'lunch: Oats 50 g, 190',
      'lunch: Egg 2 serving:one, 140',
      'lunch: Egg 2 serving:one, 140',
    ])
    await page.swipe('Oats', -100)
    expect(page.text()).toContain('280 kcal eaten')
    expect(page.has('Oats')).toBe(false)
    await page.tap('Undo')
    expect(page.text()).toContain('470 kcal eaten')
    expect(await linesOf(app), 'where it stood').toEqual([
      'lunch: Oats 50 g, 190',
      'lunch: Egg 2 serving:one, 140',
      'lunch: Egg 2 serving:one, 140',
    ])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says of a food without calories that they are missing, and does not count the day as whole', async ({
    app,
    page,
    oats: _oats,
  }) => {
    await page.open('/')
    await page.tap('About this day')
    expect(page.isOn('Not all'), 'nothing was logged').toBe(true)
    await page.tap('Close')
    await page.open('/add?meal=lunch&q=oats')
    await page.tap('Add Oats')
    await page.tap('About this day')
    expect(page.isOn('Yes')).toBe(true)
    await page.tap('Close')

    await app.stored(record({ name: 'Broth', nutrients: { protein: 5 } }))
    await page.open('/add?meal=lunch&q=broth')
    expect(page.sheet()).toContain('Broth 100 g No calories given ?')
    await page.tap('Add Broth')
    expect(page.text(), 'what is known is the least it can be').toContain('at least 380 kcal eaten Protein 18 g')
    expect(page.text()).toContain('Lunch at least 380 Oats 100 g ~380 Broth 100 g No calories given ?')
    await page.tap('About this day')
    expect(page.isOn('Not all')).toBe(true)
    await page.tap('Yes')
    expect(page.isOn('Yes'), 'but they may know better').toBe(true)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps the day as it was when the phone cannot store a change, and says so', async ({ app, page, oats }) => {
    await logged(app, oats, 100)
    await page.open('/')
    await noRoomLeft()
    await page.swipe('Oats', -100)
    expect(page.row('Oats')).toBe('100 g 380')
    expect(page.text()).toContain('380 kcal eaten')
    expect(page.text()).not.toContain('Deleted')
    await page.tap('Oats')
    await page.type('Amount', '50')
    await page.tap('Save')
    expect(page.sheet(), 'the sheet waits with what was typed').toContain('190 kcal')
    expect(await linesOf(app)).toEqual(['lunch: Oats 100 g, 380'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('copies a meal of an earlier day to the days that are chosen, and saves one as a recipe', async ({
    app,
    page,
    oats,
  }) => {
    const [egg, before] = [await app.stored(EGG), '2026-12-25']
    await logged(app, oats, 50, { date: before })
    await logged(app, egg, 2, { unit: 'serving:one', date: before })
    await page.open(`/?date=${before}`)
    expect(page.text()).toContain('Friday 25 December 2026')
    await page.tap('Lunch')
    await page.tap('Copy to other days')
    expect(page.sheet(), 'no day that is still to come').toContain('Sat 26 Sun 27 Mon 28 Copy')
    await page.tap('Mon 28')
    await page.tap('Copy')
    expect(page.text()).toContain('Lunch Copied Undo')
    const lunch = ['lunch: Oats 50 g, 190', 'lunch: Egg 2 serving:one, 140']
    expect(await linesOf(app, '2026-12-26'), 'the next day was chosen already').toEqual(lunch)
    expect(await linesOf(app, '2026-12-27')).toEqual([])
    expect(await linesOf(app)).toEqual(lunch)
    await page.tap('Undo')
    expect(await linesOf(app)).toEqual([])
    expect(await linesOf(app, before)).toEqual(lunch)

    await page.tap('Lunch')
    await page.tap('Save as recipe')
    expect(page.sheet()).toMatch(/^Save as recipe/)
    await page.type('Name', 'Breakfast bowl')
    await page.tap('Save')
    expect(page.text()).toContain('Breakfast bowl Saved in your library')
    await page.open('/library')
    expect(page.row('Breakfast bowl')).toBe('2 foods 330')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes a logged recipe apart into its foods, and puts it together again', async ({ app, page, oats }) => {
    await app.ask(recipes.add, { body: { name: 'Porridge', servings: 2, ingredients: [grams(oats, 200)] } })
    await page.open('/add?meal=lunch&q=porridge')
    await page.tap('Add Porridge')
    expect(page.row('Porridge')).toBe('1 × portion (100 g) 380')
    await page.tap('Porridge')
    await page.tap('More')
    await page.tap('Unpack ingredients')
    expect(page.text()).toContain('Split into its foods Undo')
    expect(await linesOf(app)).toEqual(['lunch: Oats 100 g, 380'])
    await page.tap('Undo')
    expect(await linesOf(app)).toEqual(['lunch: Porridge 1 serving:portion, 380'])
  })
})
