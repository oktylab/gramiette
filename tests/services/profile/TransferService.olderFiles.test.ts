import { describe, expect } from 'vitest'
import { z } from 'zod'
import { readings } from '@/contracts/readings'
import { checkIns } from '@/contracts/checkIns'
import { dataFiles, ExportFile, FirstExportFile } from '@/contracts/dataFiles'
import { diary } from '@/contracts/diary'
import { energy } from '@/contracts/energy'
import { goals } from '@/contracts/goals'
import { profile } from '@/contracts/profile'
import { recentSearches } from '@/contracts/recentSearches'
import { recipes } from '@/contracts/recipes'
import { servings } from '@/contracts/servings'
import { targets } from '@/contracts/targets'
import fileOf1 from '../../plugins/stubs/older/file-1.0.0.json'
import { PHONE_1_0_0 } from '../../plugins/olderPhone'
import { it as base } from '../../plugins/it'

/**
 * `file`: one of version 1, as 1.0.0 wrote it. Those of the versions before it had less, or parts that are gone since:
 * `takeIn(then)` imports it with those parts; `early`: it with all that an app with the AI, imports, plans and fasting
 * kept; `date`, and `at`: a moment of it; `id(n)`: an id for a row
 */
const it = base
  .extend('date', '2026-12-07')
  .extend('at', '2026-12-07T08:00:00Z')
  .extend(
    'id',
    () =>
      (n: number): string =>
        `00000000-0000-4000-8000-00000000000${n}`,
  )
  .extend('file', () => FirstExportFile.parse(fileOf1))
  .extend('early', ({ at, id, file }) => ({
    ...file,
    profile: {
      ...file.profile,
      settings: {
        ...z.looseObject({}).parse(file.profile.settings),
        dayStartHour: 3,
        aiPhotoConsent: true,
        planDays: 30,
        fasting: { enabled: true, goalHours: 16 },
        today: { order: ['fasting', 'meals', 'overview'], hidden: ['week'] },
        energyModel: { palSitting: 1.55, checkInEvery: 14 },
      },
    },
    diaryEntries: file.diaryEntries.map((entry) => ({
      ...entry,
      sourceKind: entry.name === 'My bread' ? 'ai_photo' : 'import',
      importId: id(4),
      aiAnalysisId: id(5),
    })),
    bodyWeights: file.bodyWeights.map((weight) => ({ ...weight, importId: id(4) })),
    userImports: [{ id: id(4), app: 'cronometer', fileNames: [], stats: {}, createdAt: at }],
    aiAnalyses: [{ id: id(5), provider: 'anthropic', model: 'x', status: 'confirmed', createdAt: at }],
    mealPlan: [{ id: id(6), savedMealId: id(3), foodId: null, mealSlot: 'breakfast', days: [1], position: 0 }],
    fasts: [{ id: id(7), startedAt: at, endedAt: null, goalHours: 16 }],
  }))
  .extend('takeIn', ({ app, file }) => (then: object): Promise<unknown> => {
    return app.ask(dataFiles.import, { body: { ...file, ...then } })
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('import, of a file from an earlier version', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('that knew no factor for the activity', async ({ app, file, takeIn }) => {
    const { activityFactor: _unknown, ...known } = file.profile
    await takeIn({ profile: known })
    expect((await app.ask(profile.get, {})).user).toMatchObject({ displayName: 'Mina', activityFactor: null })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('that kept no pace with a goal', async ({ app, file, takeIn }) => {
    const older = file.goals.map(({ pace: _p, kgPerWeek: _k, reachOn: _r, kcalPerDay: _c, ...goal }) => goal)
    await takeIn({ goals: older })
    const { current } = await app.ask(goals.list, {})
    expect(current).toMatchObject({ kind: 'lose', pctPerWeek: -0.5, targetKg: 58, pace: null, kgPerWeek: null })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('that had the AI, plans and fasting in its settings', async ({ app, early }) => {
    await app.ask(dataFiles.import, { body: early })
    const { user } = await app.ask(profile.get, {})
    expect(user.settings).toMatchObject({ dayStartHour: 3, energyModel: { checkInEvery: 14 } })
    for (const gone of ['aiPhotoConsent', 'planDays', 'fasting']) expect(user.settings).not.toHaveProperty(gone)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('that had entries of the AI and of imports', async ({ app, date, early }) => {
    await app.ask(dataFiles.import, { body: early })
    const { meals, totals } = await app.ask(diary.day, { params: { date } })
    const kinds = meals.flatMap(({ entries }) => entries.map(({ sourceKind }) => sourceKind))
    expect(kinds.sort()).toEqual(['ai_photo', 'import', 'import', 'import', 'import', 'import'])
    expect(totals.count).toBe(6)
    const { items } = await app.ask(readings.list, { query: { from: date, to: date, kind: 'weight' } })
    expect(items).toMatchObject([{ value: 63.4 }])
    // and what reads the settings and the entries has an answer
    await app.ask(energy.get, { query: { date } })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('whose recipes knew no recipes in them', async ({ app, file, takeIn }) => {
    const { recipeIngredients } = file
    await takeIn({ recipeIngredients: recipeIngredients.map(({ ingredientRecipeId: _unknown, ...line }) => line) })
    const { recipe } = await app.ask(recipes.get, { params: { id: PHONE_1_0_0.made.recipe } })
    expect(recipe.ingredients.map(({ amount, recipeId }) => [amount, recipeId])).toEqual([
      [200, null],
      [50, null],
    ])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('that had check-ins and portions of the person', async ({ app, date, at, id, takeIn }) => {
    const said = {
      ...{ modelVersion: 2, expenditure: 2150, expenditureSd: 100, tissueKg: 58.5, waterKg: 0.4, kgPerWeek: null },
      ...{ verdict: 'onTrack', basis: { loggedDays: 9 }, previous: { energy: 2000 }, proposed: { energy: 1950 } },
    }
    const accepted = { ...said, date: '2026-12-01', status: 'accepted', applied: { energy: 1950 } }
    const skipped = { ...said, date, status: 'skipped', applied: null }
    const slice = { foodId: PHONE_1_0_0.made.bread, label: 'my slice', quantity: 42.5, unit: 'g' }
    await takeIn({
      checkIns: [accepted, skipped].map((checkIn, i) => ({ ...checkIn, id: id(i + 1), goalId: null, createdAt: at })),
      userServings: [{ ...slice, id: id(3), createdAt: at }],
    })
    expect((await app.ask(checkIns.list, {})).history).toMatchObject([skipped, accepted])
    // the first of them is on the day of the targets, which are still there
    const { current } = await app.ask(targets.get, { query: { date } })
    expect(current).toEqual({ energy: 2000, protein: 120 })
    expect((await app.ask(servings.list, {})).items).toMatchObject([slice])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('comes in whole, with every answer as 1.0.0 gave it, and names the one setting that went', async ({
    app,
    file,
  }) => {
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

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is the same data once it was written again', async ({ app }) => {
    await app.ask(dataFiles.import, { body: fileOf1 })
    const again = ExportFile.parse(JSON.parse((await app.file(dataFiles.export, {})).text))
    const { items } = await app.ask(recipes.list, {})
    expect(items.map(({ name }) => name).sort()).toEqual(['Bowl', 'Granola', 'Lunch out', 'Mornings'])
    await app.ask(profile.erase, {})
    await app.ask(dataFiles.import, { body: again })
    expect(again.version).toBe(2)
    expect(await app.ask(recipes.list, {})).toEqual({ items })
  })
})
