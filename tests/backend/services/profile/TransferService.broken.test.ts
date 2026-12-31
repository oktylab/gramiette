import { describe, expect } from 'vitest'
import { dataFiles } from '@/shared/schemas/profile/dataFiles'
import { withRecord } from '../../../plugins/builders/records'
import { type ChangeRecipes, type Exported, it } from './TransferService.it'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('import, of a file that is broken', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for<[string, (whole: Exported, withRecipes: ChangeRecipes) => unknown]>([
    ['is something else', () => ({ hello: 1 })],
    ['is no object', () => null],
    ['is of a later version', (whole) => ({ ...whole, version: 99 })],
    ['is of another app', (whole) => ({ ...whole, format: 'other-export' })],
    ['has a weight that is no number', (whole) => withRecord(whole, 'weight', { value: 'heavy' })],
    ['has a weight nobody has', (whole) => withRecord(whole, 'weight', { value: 820 })],
    ['has a day with a mark it does not know', (whole) => withRecord(whole, 'day', { tags: ['windy'] })],
    ['has targets from nowhere', (whole) => withRecord(whole, 'targets', { source: 'guess' })],
    ['has a goal that loses upwards', (whole) => withRecord(whole, 'goal', { pctPerWeek: 0.5 })],
    ['has a record of a kind it does not know', (whole) => withRecord(whole, 'day', { kind: 'shoe' })],
    ['has a date that is none', (whole) => ({ ...whole, profile: { ...whole.profile, createdAt: 'long ago' } })],
    [
      'has two goals from one day on',
      (whole) => ({
        ...whole,
        records: whole.records.flatMap((row) =>
          row.data.kind === 'goal' ? [row, { ...row, id: '11111111-1111-4111-8111-111111111111' }] : [row],
        ),
      }),
    ],
    [
      'has an entry without a name',
      (whole) => ({ ...whole, diaryEntries: [{ ...whole.diaryEntries[0], name: null }] }),
    ],
    ['has a recipe for nobody', (whole, withRecipes) => withRecipes(whole, (recipe) => ({ ...recipe, servings: 0 }))],
    [
      'has an ingredient without an amount',
      (whole, withRecipes) =>
        withRecipes(whole, (recipe) => ({
          ...recipe,
          ingredients: recipe.ingredients.map((line) => ({ ...line, amount: null })),
        })),
    ],
    [
      'has an ingredient without its copy',
      (whole, withRecipes) =>
        withRecipes(whole, (recipe) => ({
          ...recipe,
          ingredients: recipe.ingredients.map((line) => ({ ...line, snapshot: undefined })),
        })),
    ],
  ])(
    'a file that %s is refused, and everything stays as it was',
    async ([, broken], { app, exported, file, comparable, withRecipes }) => {
      expect(await app.refusal(dataFiles.import, { body: broken(file, withRecipes) })).toBe('bad_export')
      expect(comparable(await exported())).toEqual(comparable(file))
    },
  )

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says so when it comes from an older version, and everything stays as it was', async ({
    app,
    exported,
    file,
    comparable,
  }) => {
    for (const version of [1, 2])
      expect(await app.refusal(dataFiles.import, { body: { ...file, version } })).toBe('older_version')
    expect(comparable(await exported())).toEqual(comparable(file))
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('refuses a file with a recipe in itself, directly or through another', async ({
    app,
    granola,
    exported,
    file,
    comparable,
  }) => {
    const outer = file.foods.find(({ name }) => name === 'Muesli bar')?.id ?? ''
    for (const foodId of [outer, granola]) {
      const looped = file.foods.map(({ recipe, ...food }) => {
        const [first] = recipe?.ingredients ?? []
        return { ...food, recipe: food.id === granola ? { ...recipe, ingredients: [{ ...first, foodId }] } : recipe }
      })
      expect(await app.refusal(dataFiles.import, { body: { ...file, foods: looped } })).toBe('bad_export')
    }
    expect(comparable(await exported())).toEqual(comparable(file))
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('refuses a wrong value in each column that holds data, and everything stays as it was', async ({
    app,
    exported,
    file,
    comparable,
  }) => {
    const bread = (wrong: object): Exported => ({
      ...file,
      foods: file.foods.map((food) => (food.name === 'Pain maison' ? { ...food, ...wrong } : food)),
    })
    const entry = (wrong: object): Exported => ({
      ...file,
      diaryEntries: file.diaryEntries.map((row, i) => (i === 0 ? { ...row, ...wrong } : row)),
    })
    const portion = { id: 'slice', label: 'Slice', quantity: 40, unit: 'spoon' }
    const broken: Record<string, unknown> = {
      'the name in another language': bread({ names: { fr: 3 } }),
      'the values of a food': bread({ nutrients: { energy: 'much' } }),
      'a nutrient there is not': bread({ nutrients: { sunshine: 1 } }),
      'how sure a value is': bread({ nutrientFlags: { energy: 'odd' } }),
      'a serving in an unknown unit': bread({ servings: [portion] }),
      'a score there is not': bread({ scores: { nova: 9 } }),
      'a mark there is not': bread({ qualityFlags: ['odd'] }),
      'the values of an entry': entry({ nutrients: { energy: 'much' } }),
      'how sure the value of an entry is': entry({ nutrientFlags: { energy: 'odd' } }),
      'the copy of what was eaten': entry({ snapshot: { name: 'Oats' } }),
      'a serving of a food that is kept': {
        ...file,
        keptFoods: file.keptFoods.map((row) => ({ ...row, servings: [portion] })),
      },
      'a search that is no text': { ...file, recentSearches: [3] },
    }
    for (const [what, body] of Object.entries(broken))
      expect.soft(await app.refusal(dataFiles.import, { body }), what).toBe('bad_export')
    expect(comparable(await exported())).toEqual(comparable(file))
  })
})
