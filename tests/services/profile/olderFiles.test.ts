import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { readings } from '@/contracts/readings'
import { dataFiles, ExportFile, FirstExportFile } from '@/contracts/dataFiles'
import { diary } from '@/contracts/diary'
import { energy } from '@/contracts/energy'
import { goals } from '@/contracts/goals'
import { profile } from '@/contracts/profile'
import { recentSearches } from '@/contracts/recentSearches'
import { recipes } from '@/contracts/recipes'
import fileOf1 from '../../stubs/older/file-1.0.0.json'
import { PHONE_1_0_0 } from '../../support/olderPhone'
import { openApp } from '../../support/openApp'

const DATE = '2026-12-07'
const day = { params: { date: DATE } }
const AT = `${DATE}T08:00:00Z`
const id = (n: number): string => `00000000-0000-4000-8000-00000000000${n}`

// Files of version 1, as 1.0.0 wrote them. Those of the versions before it had less, or parts that are gone since.
describe('a file with the data from an earlier version', () => {
  const app = openApp()
  const file = FirstExportFile.parse(fileOf1)
  const { made } = PHONE_1_0_0

  const takeIn = (then: object): Promise<unknown> => app.ask(dataFiles.import, { body: { ...file, ...then } })

  it('that knew no factor for the activity', async () => {
    const { activityFactor: _unknown, ...known } = file.profile
    await takeIn({ profile: known })
    expect((await app.ask(profile.get, {})).user).toMatchObject({ displayName: 'Mina', activityFactor: null })
  })

  it('that kept no pace with a goal', async () => {
    const older = file.goals.map(({ pace: _p, kgPerWeek: _k, reachOn: _r, kcalPerDay: _c, ...goal }) => goal)
    await takeIn({ goals: older })
    const { current } = await app.ask(goals.list, {})
    expect(current).toMatchObject({ kind: 'lose', pctPerWeek: -0.5, targetKg: 58, pace: null, kgPerWeek: null })
  })

  it('that had the AI, imports, plans and fasting', async () => {
    const entries = file.diaryEntries.map((entry) => ({
      ...entry,
      sourceKind: entry.name === 'My bread' ? 'ai_photo' : 'import',
      importId: id(4),
      aiAnalysisId: id(5),
    }))
    const settings = {
      ...z.looseObject({}).parse(file.profile.settings),
      dayStartHour: 3,
      aiPhotoConsent: true,
      planDays: 30,
      fasting: { enabled: true, goalHours: 16 },
      today: { order: ['fasting', 'meals', 'overview'], hidden: ['week'] },
      energyModel: { palSitting: 1.55, checkInEvery: 14 },
    }
    await takeIn({
      profile: { ...file.profile, settings },
      diaryEntries: entries,
      bodyWeights: file.bodyWeights.map((weight) => ({ ...weight, importId: id(4) })),
      userImports: [{ id: id(4), app: 'cronometer', fileNames: [], stats: {}, createdAt: AT }],
      aiAnalyses: [{ id: id(5), provider: 'anthropic', model: 'x', status: 'confirmed', createdAt: AT }],
      mealPlan: [{ id: id(6), savedMealId: id(3), foodId: null, mealSlot: 'breakfast', days: [1], position: 0 }],
      fasts: [{ id: id(7), startedAt: AT, endedAt: null, goalHours: 16 }],
    })

    const { user } = await app.ask(profile.get, {})
    expect(user.settings).toMatchObject({ dayStartHour: 3, energyModel: { checkInEvery: 14 } })
    for (const gone of ['aiPhotoConsent', 'planDays', 'fasting']) expect(user.settings).not.toHaveProperty(gone)
    const { meals, totals } = await app.ask(diary.day, day)
    const kinds = meals.flatMap(({ entries: eaten }) => eaten.map(({ sourceKind }) => sourceKind))
    expect(kinds.sort()).toEqual(['ai_photo', 'import', 'import', 'import', 'import', 'import'])
    expect(totals.count).toBe(6)
    const { items } = await app.ask(readings.list, { query: { from: DATE, to: DATE, kind: 'weight' } })
    expect(items).toMatchObject([{ value: 63.4 }])
    // and what reads the settings and the entries has an answer
    await app.ask(energy.get, { query: { date: DATE } })
  })

  it('whose recipes knew no recipes in them', async () => {
    const { recipeIngredients } = file
    await takeIn({ recipeIngredients: recipeIngredients.map(({ ingredientRecipeId: _unknown, ...line }) => line) })
    const { recipe } = await app.ask(recipes.get, { params: { id: made.recipe } })
    expect(recipe.ingredients.map(({ amount, recipeId }) => [amount, recipeId])).toEqual([
      [200, null],
      [50, null],
    ])
  })

  it('comes in whole, with every answer as 1.0.0 gave it, and names the one setting that went', async () => {
    const { imported, ignored } = await app.ask(dataFiles.import, { body: fileOf1 })
    expect(ignored).toEqual(['settings.weeklySummary'])
    expect(imported).toMatchObject({
      recipes: file.recipes.length + file.savedMeals.length,
      bodyReadings: file.bodyWeights.length + file.bodyMeasurements.length,
      diaryEntries: file.diaryEntries.length,
    })
    const mornings = (await app.ask(recipes.list, {})).items.find(({ name }) => name === 'Mornings')
    expect(mornings).toMatchObject({ split: true, servings: 1 })
    expect((await app.ask(recentSearches.list, {})).items).toEqual(['oats', 'milk'])
  })

  it('is the same data once it was written again', async () => {
    await app.ask(dataFiles.import, { body: fileOf1 })
    const again = ExportFile.parse(JSON.parse((await app.file(dataFiles.export, {})).text))
    const before = await app.ask(recipes.list, {})
    await app.ask(profile.erase, {})
    await app.ask(dataFiles.import, { body: again })
    expect(again.version).toBe(2)
    expect(await app.ask(recipes.list, {})).toEqual(before)
  })
})
