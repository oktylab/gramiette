import { describe, expect } from 'vitest'
import { dataFiles } from '@/shared/schemas/profile/dataFiles'
import { type Exported, it as base } from './dataFile.it'
import { CHECK_IN, GOAL, TYPED, withRecord } from '../../plugins/builders/records'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Row = Record<string, unknown>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('withRow', ({ file }) => (data: Row): Exported => {
    const id = '11111111-1111-4111-8111-111111111111'
    return { ...file, records: [...file.records, { ...file.records[0], id, date: '2026-10-20', data }] }
  })
  .extend('withBread', ({ file }) => (wrong: Row): Exported => {
    const foods = file.foods.map((food) => (food.name === 'Pain maison' ? { ...food, ...wrong } : food))
    return { ...file, foods }
  })
  .extend('withEntry', ({ file }) => (wrong: Row): Exported => {
    const [first, ...others] = file.diaryEntries
    return { ...file, diaryEntries: [{ ...first, ...wrong }, ...others] }
  })
  .extend(
    'taken',
    ({ app, file, exported, comparable }) =>
      async (broken: Record<string, unknown>, refused = 'bad_export'): Promise<string[]> => {
        const wrong: string[] = []
        for (const [what, body] of Object.entries(broken)) {
          const code = await app.refusal(dataFiles.import, { body: new Blob([JSON.stringify(body)]) })
          if (code !== refused) wrong.push(`${what}: ${code}`)
        }
        const same = JSON.stringify(comparable(await exported())) === JSON.stringify(comparable(file))
        return same ? wrong : [...wrong, 'something is not as it was']
      },
  )

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('a file that is broken is refused, and everything stays as it was', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('when it is another file, or one of another version', async ({ app, file, taken }) => {
    const [goal] = file.records.filter(({ data }) => data.kind === 'goal')
    expect(
      await taken({
        'something else': { hello: 1 },
        'no object': null,
        'a later version': { ...file, version: 99 },
        'another app': { ...file, format: 'other-export' },
        'a date that is none': { ...file, profile: { ...file.profile, createdAt: 'long ago' } },
        'a search that is no text': { ...file, recentSearches: [3] },
        'two goals from one day on': {
          ...file,
          records: [...file.records, { ...goal, id: '11111111-1111-4111-8111-111111111111' }],
        },
      }),
    ).toEqual([])
    expect(await app.refusal(dataFiles.import, { body: new Blob(['{']) })).toBe('invalid_json')
    expect(
      await taken({ 'version 1': { ...file, version: 1 }, 'version 2': { ...file, version: 2 } }, 'older_version'),
    ).toEqual([])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('when one record in it cannot be', async ({ file, withRow, taken }) => {
    expect(
      await taken({
        'a weight in words': withRecord(file, 'weight', { value: 'heavy' }),
        'a weight nobody has': withRecord(file, 'weight', { value: 401 }),
        'a weight under it': withRow({ kind: 'weight', value: 19, ...TYPED }),
        'a waist of nothing': withRecord(file, 'waist', { value: 0 }),
        'a reading from nowhere': withRecord(file, 'weight', { source: 'guess' }),
        'no skipped reading': withRow({ kind: 'scaleSkip', readings: [] }),
        'a skipped waist': withRow({ kind: 'scaleSkip', readings: ['waist'] }),
        'a day of an unknown status': withRecord(file, 'day', { status: 'half' }),
        'a day with an unknown mark': withRecord(file, 'day', { tags: ['windy'] }),
        'targets from nowhere': withRecord(file, 'targets', { source: 'guess' }),
        'a goal that loses upwards': withRecord(file, 'goal', { pctPerWeek: 0.5 }),
        'a goal that holds and loses': withRow({ ...GOAL, aim: 'maintain' }),
        'a goal with two paces': withRow({ ...GOAL, kcalPerDay: 1800 }),
        'a day to reach nothing on': withRow({ ...GOAL, targetKg: null }),
        'a check-in nobody answered': withRow({ ...CHECK_IN, status: null }),
        'a kind nobody knows': withRow({ kind: 'shoe', value: 42 }),
      }),
    ).toEqual([])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('when one food, recipe or entry in it cannot be', async ({
    granola,
    file,
    withRecipes,
    withBread,
    withEntry,
    taken,
  }) => {
    const slice = { id: 'slice', label: 'Slice', quantity: 40, unit: 'spoon' }
    const lines = (wrong: Row): unknown =>
      withRecipes(file, (recipe) => ({
        ...recipe,
        ingredients: recipe.ingredients.map((line) => ({ ...line, ...wrong })),
      }))
    const granolaOf = (foodId: string): unknown => ({
      ...file,
      foods: file.foods.map(({ recipe, ...food }) => {
        const [first] = recipe?.ingredients ?? []
        return { ...food, recipe: food.id === granola ? { ...recipe, ingredients: [{ ...first, foodId }] } : recipe }
      }),
    })
    expect(
      await taken({
        'the name in another language': withBread({ names: { fr: 3 } }),
        'the values of a food': withBread({ nutrients: { energy: 'much' } }),
        'a nutrient there is not': withBread({ nutrients: { sunshine: 1 } }),
        'how sure a value is': withBread({ nutrientFlags: { energy: 'odd' } }),
        'a serving in an unknown unit': withBread({ servings: [slice] }),
        'a score there is not': withBread({ scores: { nova: 9 } }),
        'a mark there is not': withBread({ qualityFlags: ['odd'] }),
        'a serving of a food that is kept': {
          ...file,
          keptFoods: file.keptFoods.map((row) => ({ ...row, servings: [slice] })),
        },
        'an entry without a name': withEntry({ name: null }),
        'an amount written as a text': withEntry({ amount: '60' }),
        'a meal that is a number': withEntry({ mealSlot: 3 }),
        'the values of an entry': withEntry({ nutrients: { energy: 'much' } }),
        'how sure the value of an entry is': withEntry({ nutrientFlags: { energy: 'odd' } }),
        'the copy of what was eaten': withEntry({ snapshot: { name: 'Oats' } }),
        'a recipe for nobody': withRecipes(file, (recipe) => ({ ...recipe, servings: 0 })),
        'an ingredient without an amount': lines({ amount: null }),
        'an ingredient without its copy': lines({ snapshot: undefined }),
        'a recipe in itself': granolaOf(granola),
        'a recipe in itself through another': granolaOf(file.foods.find(({ name }) => name === 'Muesli bar')?.id ?? ''),
      }),
    ).toEqual([])
  })
})
