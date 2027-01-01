import { describe, expect } from 'vitest'
import { foods } from '@/shared/schemas/foods/foods'
import { recipes } from '@/shared/schemas/foods/recipes'
import { linesOf, logged } from '../../../plugins/builders/diaryLines'
import { plain, record } from '../../../plugins/builders/foods'
import { planned } from '../../../plugins/builders/planned'
import { grams, portions } from '../../../plugins/builders/recipes'
import { it as base } from '../../../plugins/onPages'
import { network } from '../../../plugins/stubs/network'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('beef', async ({ app }) => {
    await planned(app)
    return app.stored(plain('beef', 'Beef', 200, { nutrients: { energy: 200, protein: 20, fat: 10 } }))
  })
  .extend('ragu', async ({ app, beef }) => {
    const tomato = await app.stored(plain('tomato', 'Tomato', 20))
    const { item } = await app.ask(recipes.add, {
      body: { name: 'Ragu', servings: 4, cookedWeightG: 400, ingredients: [grams(beef, 300), grams(tomato, 200)] },
    })
    return { id: item.id, beef, tomato }
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the recipes of a person', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('writes a recipe down food by food, and saves the numbers of one portion', async ({ app, page, beef }) => {
    await logged(app, beef, 100)
    await logged(app, await app.stored(plain('tomato', 'Tomato, raw', 20)), 50)
    await page.open('/recipes/new')
    expect(page.sheet(), 'the recipe itself comes first').toBe('')
    await page.tap('Add an ingredient')
    expect(page.sheet(), 'with the foods they eat').toMatch(/^What is in it\? .*Beef 100 g/)
    await page.tap('Add Beef')
    expect(page.sheet()).toContain('Done, 1 food')
    await page.tap(/^Tomato/)
    await page.type('Amount', '200')
    expect(page.sheet()).toContain('40 kcal')
    await page.tap('Done')
    expect(page.text()).toContain('Beef 200 kcal 100 g Tomato')

    await page.type('Beef, g', '150*2')
    expect(page.text()).toContain('Whole dish 640 kcal')
    await page.type('Portions', '')
    await page.tap('Add the portions')
    expect((await app.ask(foods.own, {})).items, 'nothing is saved without portions').toEqual([])
    await page.type('Portions', '4')
    expect(page.text()).toContain('One portion 160 kcal 15 g Protein ? g Carbs 7.5 g Fat')

    await page.type(/^Tomato.*, g/, '')
    expect(page.text()).toContain('1 to check')
    await page.tap('Save')
    expect(page.sheet()).toContain('Save without 1 ingredient?')
    await page.tap('Cancel')
    await page.type(/^Tomato.*, g/, '200')
    await page.type('Cooked weight', '400')
    await page.tap('Save')
    expect(page.row('Beef and tomato'), 'called after what is most in it').toBe('1 portion 160')

    await page.tap('Beef and tomato')
    expect(page.text()).toContain('4 portions, 100 g each')
    await page.tap('Whole')
    expect(page.text()).toContain('640 kcal Protein at least 60 g')
    await page.tap('100 g')
    expect(page.text(), 'of the cooked weight').toContain('160 kcal Protein at least 15 g')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('cooks a recipe for more or fewer, and keeps the new size only when it is told to', async ({
    app,
    page,
    ragu,
  }) => {
    const kept = async (): Promise<unknown> => (await app.ask(foods.get, { params: { id: ragu.id } })).item.recipe
    await page.open(`/recipes/${ragu.id}`)
    expect(page.has('Keep this size')).toBe(false)
    await page.type('Portions', '3')
    expect(page.text()).toContain('Beef 225 g 450 Tomato 150 g 30')
    expect(page.text(), 'a portion stays what it is').toContain('160 kcal')
    expect(await kept()).toMatchObject({ servings: 4 })

    await page.tap('Keep this size')
    expect(page.text()).toContain('Ragu Now makes 3 portions Undo')
    expect(page.text()).toContain('3 portions, 100 g each')
    expect(await kept()).toMatchObject({
      servings: 3,
      cookedWeightG: 300,
      ingredients: [{ amount: 225 }, { amount: 150 }],
    })
    await page.tap('Undo')
    expect(await kept()).toMatchObject({
      servings: 4,
      cookedWeightG: 400,
      ingredients: [{ amount: 300 }, { amount: 200 }],
    })

    await page.type('Portions', '0.1')
    expect(page.text(), 'a small amount keeps its tenths').toContain('Beef 7.5 g 15 Tomato 5 g 1')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('counts a recipe in a recipe, says when one would contain itself, and leaves both as they were', async ({
    app,
    page,
    ragu,
  }) => {
    const broth = await app.stored(record({ name: 'Broth', nutrients: { protein: 5 } }))
    const { item: lasagne } = await app.ask(recipes.add, {
      body: { name: 'Lasagne', servings: 2, ingredients: [portions(ragu.id, 1), grams(broth, 50)] },
    })
    await logged(app, broth, 100)
    await logged(app, lasagne.id, 1, { unit: 'serving' })
    await page.open(`/recipes/${lasagne.id}`)
    expect(page.text(), '160 kcal of a portion of ragu, and a broth nobody knows the calories of').toContain(
      'at least 80 kcal',
    )
    expect(page.text()).toContain('Ragu 1 × portion 160 Broth 50 g')
    await page.tap('Ragu')
    expect(page.text()).toContain('4 portions, 100 g each')

    await page.tap('More')
    await page.tap('Edit')
    await page.tap('Add an ingredient')
    await page.tap('Add Lasagne')
    await page.tap(/^Done/)
    await page.tap('Save')
    expect(page.text()).toContain('One of these recipes already contains this one')
    expect(page.text(), 'and what was typed is still there').toContain('Edit recipe')
    const { item } = await app.ask(foods.get, { params: { id: ragu.id } })
    expect(item.recipe?.ingredients).toHaveLength(2)

    await page.swipe('Lasagne', -100)
    expect(page.text()).toContain('Lasagne Removed Undo')
    await page.tap('Beef')
    await page.tap('More')
    await page.tap('Choose another food')
    await page.tap(/^Broth/)
    await page.tap('Done')
    expect(page.text()).toContain('Broth No calories given 300 g')
    await page.tap('Save')
    expect(page.text(), 'only the tomato is known').toContain('at least 10 kcal')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('logs a recipe by the portion or food by food, with an amount changed for this once', async ({
    app,
    page,
    ragu,
  }) => {
    network({ openfoodfacts: 'offline' })
    await app.stored(plain('lean', 'Beef, lean', 120))
    await page.open(`/recipes/${ragu.id}`)
    await page.tap('Add to a meal')
    await page.type('Amount', '1.5')
    expect(page.sheet()).toContain('240 kcal 150 g')
    await page.tap('Add')
    expect(page.text()).toContain('Ragu Added to Lunch Undo')
    expect(await linesOf(app)).toEqual(['lunch: Ragu 1.5 serving:portion, 240'])

    const ingredients = [grams(ragu.beef, 300), grams(ragu.tomato, 200)]
    const { item: split } = await app.ask(recipes.add, {
      body: { name: 'Sauce', servings: 4, split: true, ingredients },
    })
    await page.open(`/recipes/${split.id}`)
    expect(page.text()).toContain('2 foods')
    await page.tap('Add to a meal')
    expect(page.sheet()).toContain('Beef 75 g 150 Tomato 50 g 10')
    await page.tap('Tomato')
    await page.type('Amount', '120')
    await page.tap('Done')
    await page.tap('Beef')
    await page.tap('More')
    await page.tap('Another food')
    await page.tap('Beef, lean')
    await page.tap('Done')
    await page.tap('Lunch')
    await page.tap('Dinner')
    await page.tap('Add')
    expect(await linesOf(app), 'as the foods it is made of').toEqual([
      'lunch: Ragu 1.5 serving:portion, 240',
      'dinner: Beef, lean 75 g, 90',
      'dinner: Tomato 120 g, 24',
    ])
    await page.tap('Undo')
    expect(await linesOf(app)).toHaveLength(1)
    await page.open('/')
    expect(page.text()).toContain('240 kcal eaten')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('copies, shares, deletes and brings back a recipe', async ({ app, page, ragu }) => {
    await page.open(`/recipes/${ragu.id}`)
    await page.tap('More')
    await page.tap('Share as text')
    expect(await navigator.clipboard.readText()).toBe(
      'Ragu\n4 portions\n\n300 g Beef\n200 g Tomato\n\nPer portion: 160 kcal, Protein at least 15 g, Fat at least 8 g',
    )
    await page.tap('More')
    await page.tap('Duplicate')
    expect(page.value('Name')).toBe('Ragu (copy)')
    await page.type('Name', 'x'.repeat(200))
    await page.tap('Save')
    expect((await app.ask(foods.own, {})).items.map(({ name }) => name.length).toSorted((a, b) => a - b)).toEqual([
      4, 120,
    ])

    await page.open('/library')
    await page.tap(/^x+/)
    await page.tap('More')
    await page.tap('Duplicate')
    expect(page.value('Name'), 'a long name makes room').toBe(`${'x'.repeat(113)} (copy)`)

    await page.open('/library')
    await page.tap('Ragu')
    await page.tap('More')
    await page.tap('Delete')
    expect(page.text()).toContain('Ragu Deleted Undo')
    expect(page.has('Ragu')).toBe(false)
    expect(page.row('Deleted foods')).toBe('1')
    await page.tap('Undo')
    expect(page.row('Ragu')).toBe('1 portion 160')

    await page.tap('Ragu')
    await page.tap('More')
    await page.tap('Delete')
    await page.tap('Deleted foods')
    await page.tap('Restore')
    expect(page.sheet(), 'the sheet stays, with nothing in it').toContain('No deleted foods')
    await page.tap('Close')
    expect(page.row('Ragu')).toBe('1 portion 160')
    expect(page.has('Deleted foods')).toBe(false)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stays whole when one of its foods was deleted, also after it was changed', async ({ app, page }) => {
    await planned(app)
    const nutrients = { energy: 10 }
    const { item: stock } = await app.ask(foods.add, { body: { name: 'Stock', basisUnit: 'g', nutrients } })
    const { item: soup } = await app.ask(recipes.add, {
      body: { name: 'Soup', servings: 2, ingredients: [grams(stock.id, 500)] },
    })
    await app.ask(foods.remove, { params: { id: stock.id } })
    await page.open(`/recipes/${soup.id}`)
    expect(page.text()).toContain('Stock 500 g 50')
    await page.tap('More')
    await page.tap('Edit')
    await page.type('Portions', '5')
    await page.tap('Save')
    expect(page.text()).toContain('5 portions')
    expect(page.text(), '50 kcal by five').toContain('10 kcal')
    await page.tap('Add to a meal')
    await page.tap('Add')
    expect(await linesOf(app)).toEqual(['lunch: Soup 1 serving:portion, 10'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('asks what is weighed of a food whose label only knows the finished drink', async ({ app, page }) => {
    await planned(app)
    const cocoa = plain('cocoa', 'Cocoa', 72, {
      ...{ source: 'off', basisUnit: 'ml', qualityFlags: ['prepared'], barcode: '3017620422003' },
    })
    await logged(app, await app.stored(cocoa), 200, { unit: 'ml' })
    await page.open('/recipes/new')
    await page.tap('Add an ingredient')
    await page.tap(/^Cocoa/)
    expect(page.sheet()).toContain('Powder or drink?')
    await page.tap('Finished drink')
    await page.type('Amount', '300')
    await page.tap('Done')
    expect(page.text()).toContain('Cocoa 216 kcal 300 ml')
    expect(page.text()).toContain('One portion 108 kcal')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says that an address of no recipe leads nowhere', async ({ page, ragu }) => {
    await expect(page.open(`/recipes/${ragu.beef}`)).rejects.toThrow('recipe not found')
    expect(page.text()).toContain('That no longer exists')
  })
})
