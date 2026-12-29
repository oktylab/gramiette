import { describe, expect } from 'vitest'
import { dataFiles } from '@/contracts/dataFiles'
import { type Exported, it } from '../../plugins/it/dataFile'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('import, of a file that is broken', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for<[string, (whole: Exported) => unknown]>([
    ['is something else', () => ({ hello: 1 })],
    ['is no object', () => null],
    ['is of a later version', (whole) => ({ ...whole, version: 99 })],
    ['is of another app', (whole) => ({ ...whole, format: 'other-export' })],
    [
      'has a weight that is no number',
      (whole) => ({ ...whole, bodyReadings: [{ ...whole.bodyReadings[0], value: 'heavy' }] }),
    ],
    ['has a date that is none', (whole) => ({ ...whole, profile: { ...whole.profile, createdAt: 'long ago' } })],
    [
      'has two goals that run',
      (whole) => ({
        ...whole,
        goals: [...whole.goals, { ...whole.goals[0], id: '11111111-1111-4111-8111-111111111111' }],
      }),
    ],
    // late, when most has already been replaced
    [
      'has an entry without a name',
      (whole) => ({ ...whole, diaryEntries: [{ ...whole.diaryEntries[0], name: null }] }),
    ],
    [
      'has a recipe for nobody',
      (whole) => ({ ...whole, recipes: whole.recipes.map((recipe) => ({ ...recipe, servings: 0 })) }),
    ],
    [
      'has an ingredient without an amount',
      (whole) => ({
        ...whole,
        recipes: whole.recipes.map((recipe) => ({
          ...recipe,
          ingredients: recipe.ingredients.map((line) => ({ ...line, amount: null })),
        })),
      }),
    ],
    [
      'has an ingredient without its copy',
      (whole) => ({
        ...whole,
        recipes: whole.recipes.map((recipe) => ({
          ...recipe,
          ingredients: recipe.ingredients.map((line) => ({ ...line, snapshot: undefined })),
        })),
      }),
    ],
  ])(
    'a file that %s is refused, and everything stays as it was',
    async ([, broken], { app, exported, file, comparable }) => {
      expect(await app.refusal(dataFiles.import, { body: broken(file) })).toBe('bad_export')
      expect(comparable(await exported())).toEqual(comparable(file))
    },
  )

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('refuses a file with a recipe in itself, directly or through another', async ({
    app,
    granola,
    exported,
    file,
    comparable,
  }) => {
    const outer = file.recipes.find(({ name }) => name === 'Muesli bar')?.id ?? ''
    for (const recipeId of [outer, granola]) {
      const looped = file.recipes.map((recipe) => {
        const [first] = recipe.ingredients
        return recipe.id === granola ? { ...recipe, ingredients: [{ ...first, foodId: null, recipeId }] } : recipe
      })
      expect(await app.refusal(dataFiles.import, { body: { ...file, recipes: looped } })).toBe('bad_export')
    }
    expect(comparable(await exported())).toEqual(comparable(file))
  })
})
