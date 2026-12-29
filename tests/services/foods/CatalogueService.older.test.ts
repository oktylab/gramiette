import { describe, expect } from 'vitest'
import { diary } from '@/contracts/diary'
import { diaryEntries } from '@/contracts/diaryEntries'
import { favourites } from '@/contracts/favourites'
import { foods } from '@/contracts/foods'
import { recipes } from '@/contracts/recipes'
import { servings } from '@/contracts/servings'
import { plain } from '../../plugins/builders/foods'
import { it } from '../../plugins/it/catalogue'
import { eaten, stored } from '../../plugins/person'
import { installed } from '../../plugins/shippedTables'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('update, on a phone with an older catalogue', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('draws products and own foods by their names once a new table is there', async ({ update, stay }) => {
    await stored(
      plain('1', 'Pomme', 52, { source: 'off' }),
      plain('2', 'Kiri', 300, { source: 'off', category: 'cream cheeses' }),
      plain('3', 'Xyz', 300, { source: 'user' }),
    )
    installed({ usda: ['1', [plain('4', 'Rice', 130, { icon: 'grain' })]] })
    await update()
    const icons = (await stay()).map(({ name, icon }) => [name, icon])
    expect(icons).toEqual([
      ['Kiri', 'cheese'],
      ['Pomme', 'apple'],
      // the table's own word stays
      ['Rice', 'grain'],
      ['Xyz', 'dish'],
    ])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('brings new foods and corrected values, and a food keeps its place in all that points to it', async ({
    app,
    food,
    update,
    stay,
    names,
    idOf,
  }) => {
    installed({ usda: ['1', [food('usda', '1', 'Oats', 380), food('usda', '2', 'Rice')]] })
    await update()
    const oats = await idOf('Oats')
    const entry = await eaten(oats)
    installed({
      usda: ['2', [food('usda', '1', 'Oats', 379), food('usda', '2', 'Rice'), food('usda', '3', 'Lentils')]],
    })
    await update()

    expect(await names()).toEqual(['Lentils', 'Oats', 'Rice'])
    expect((await stay()).find(({ id }) => id === oats)?.nutrients.energy).toBe(379)
    const { meals } = await app.ask(diary.day, { params: { date: entry.date } })
    const logged = meals.flatMap(({ entries }) => entries).map(({ foodId, nutrients }) => [foodId, nutrients.energy])
    expect(logged, 'the day keeps what was eaten that day').toEqual([[oats, 380]])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('brings a food that lacks what others of its table have', async ({ app, food, update, stay }) => {
    const oats = { ...food('usda', '1', 'Oats'), names: { fr: 'Avoine' }, synonyms: ['porridge'] }
    installed({ usda: ['1', [oats, food('usda', '2', 'Rice'), food('usda', '3', 'Lentils')]] })
    await update()
    expect((await stay()).map(({ name, names }) => [name, names])).toEqual([
      ['Lentils', {}],
      ['Oats', { fr: 'Avoine' }],
      ['Rice', {}],
    ])
    const { items } = await app.ask(foods.list, { query: { q: 'porridge' } })
    expect(items.map(({ name }) => name)).toEqual(['Oats'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('reads nothing when it has the version of the app', async ({ usda, update }) => {
    installed({ usda: ['1', usda('Oats')] })
    await update()
    const read = installed({ usda: ['1', usda('Oats')] })
    await update()
    expect(read).toEqual([])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('drops a food the table no longer has, unless something of the person points to it', async ({
    app,
    usda,
    update,
    names,
    idOf,
  }) => {
    installed({ usda: ['1', usda('cooked', 'logged', 'saved', 'starred', 'stays', 'unused', 'weighed')] })
    await update()
    await eaten(await idOf('logged'))
    await app.ask(favourites.save, { params: { foodId: await idOf('starred') } })
    const bowl = { foodId: await idOf('weighed'), label: 'my bowl', quantity: 240, unit: 'g' } as const
    await app.ask(servings.save, { body: bowl })
    const ingredients = [{ foodId: await idOf('cooked'), amount: 50, unit: 'g' }]
    await app.ask(recipes.save, { body: { name: 'Soup', servings: 2, ingredients } })
    // a saved meal alone points to this one: its entry goes again
    const entry = await eaten(await idOf('saved'))
    const { recipe: usual } = await app.ask(recipes.saveEaten, { body: { name: 'Usual', entryIds: [entry.id] } })
    await app.ask(diaryEntries.remove, { params: { id: entry.id } })
    installed({ usda: ['2', usda('stays')] })
    await update()

    expect(await names()).toEqual(['cooked', 'logged', 'saved', 'starred', 'stays', 'weighed'])
    expect((await app.ask(servings.list, {})).items).toHaveLength(1)
    const body = { date: '2026-12-02', mealSlot: 'dinner' }
    const { entries } = await app.ask(recipes.logFoods, { params: { id: usual.id }, body })
    expect(entries[0]?.foodId).toBe(await idOf('saved'))
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leaves own foods alone, even one with the number of a table food', async ({ app, food, update, names }) => {
    const body = { name: 'My oats', basisUnit: 'g', nutrients: { energy: 380 } } as const
    const { food: mine } = await app.ask(foods.save, { body })
    installed({ usda: ['1', [food('usda', mine.sourceId, 'Oats')]] })
    await update()
    expect(await names()).toEqual(['My oats', 'Oats'])
  })
})
