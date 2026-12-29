import { describe, expect } from 'vitest'
import { z } from 'zod'
import { profile } from '@/contracts/profile'
import { recipes } from '@/contracts/recipes'
import { it } from '../../plugins/it/dataFile'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('import, of a file with something missing or unknown', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for(['none', 'one it does not know'])(
    'draws a food whose icon in the file is %s by its name',
    async (which, { exported, file, takeIn }) => {
      const icon = which === 'none' ? undefined : 'spaceship'
      await takeIn({ ...file, foods: file.foods.map((food) => ({ ...food, icon })) })
      const bread = (await exported()).foods.find(({ name }) => name === 'Pain maison')
      expect(bread).toMatchObject({ icon: 'bread' })
    },
  )

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps an ingredient whose food or recipe is not in the file, by its copy', async ({
    app,
    granola,
    file,
    takeIn,
  }) => {
    const gone = file.recipes.map((recipe) => ({
      ...recipe,
      ingredients: recipe.ingredients.map((line) => ({
        ...line,
        foodId: line.foodId && '11111111-1111-4111-8111-111111111111',
      })),
    }))
    await takeIn({ ...file, recipes: gone })
    const { recipe } = await app.ask(recipes.get, { params: { id: granola } })
    expect(recipe.ingredients.map(({ foodId }) => foodId)).toEqual([null, null])
    expect(recipe.nutrition.total.energy).toBeCloseTo(379 * 2 + 125)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('one setting it does not know does not cost the diary: it is left out and named', async ({
    app,
    file,
    takeIn,
  }) => {
    const settings = {
      ...z.looseObject({}).parse(file.profile.settings),
      dayStartHour: 3,
      renamedLater: true,
      photoRetentionDays: 9999,
      // settings of an early version that are constants now
      habitDays: 30,
      energyModel: { checkInEvery: 14, window: 28 },
    }
    const { imported, ignored } = await takeIn({ ...file, profile: { ...file.profile, shoeSize: 38, settings } })
    expect(ignored.sort()).toEqual([
      'settings.habitDays',
      'settings.photoRetentionDays',
      'settings.renamedLater',
      'shoeSize',
    ])
    expect(imported.diaryEntries).toBe(3)
    const { user } = await app.ask(profile.get, {})
    expect(user.settings).toMatchObject({ dayStartHour: 3, energyModel: { checkInEvery: 14 } })
    expect(user.settings).not.toHaveProperty('renamedLater')
    expect(user.settings.energyModel).not.toHaveProperty('window')
  })
})
