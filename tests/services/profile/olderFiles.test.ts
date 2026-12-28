import { beforeEach, describe, expect, it } from 'vitest'
import { z } from 'zod'
import { bodyWeights } from '@/contracts/bodyWeights'
import { dataFiles, ExportFile } from '@/contracts/dataFiles'
import { diary } from '@/contracts/diary'
import { energy } from '@/contracts/energy'
import { goals } from '@/contracts/goals'
import { profile } from '@/contracts/profile'
import { recipes } from '@/contracts/recipes'
import { rings } from '@/contracts/rings'
import { stack } from '@/contracts/stack'
import { fillDiary, type Made } from '../../builders/fullDiary'
import { record } from '../../builders/foods'
import { openApp } from '../../support/openApp'
import { stored } from '../../support/person'

const DATE = '2026-12-07'
const day = { params: { date: DATE } }
const AT = `${DATE}T08:00:00Z`
const id = (n: number): string => `00000000-0000-4000-8000-00000000000${n}`

// Files that people saved with earlier versions. Each has less than one of today, or parts that are gone since.
describe('a file with the data from an earlier version', () => {
  const app = openApp()
  let file: ExportFile
  let made: Made

  beforeEach(async () => {
    await stored(record({ sourceId: '1', name: 'Oats' }))
    made = await fillDiary(app)
    file = ExportFile.parse(JSON.parse((await app.file(dataFiles.export, {})).text))
    await app.ask(profile.erase, {})
  })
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

  it('that kept no past with a plan, which still can be paused from today on', async () => {
    const older = file.userSupplements.map(({ past: _past, ...plan }) => ({
      ...plan,
      createdAt: '2026-12-01T12:00:00Z',
    }))
    await takeIn({ userSupplements: older })
    const [line] = (await app.ask(stack.list, { query: { date: DATE } })).items
    expect(line).toMatchObject({ schedule: { times: ['08:00'] }, active: true, past: [] })
    await app.ask(stack.update, { params: { id: line?.id ?? '' }, body: { active: false } })
    const { days } = await app.ask(rings.list, { query: { from: DATE, to: DATE } })
    expect(days[0]?.targets.supplements).toBe(1)
  })

  it('that had the AI, imports, plans and fasting', async () => {
    const entries = file.diaryEntries.map((entry, i) => ({
      ...entry,
      sourceKind: i === 0 ? 'ai_photo' : 'import',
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
    expect(kinds.sort()).toEqual(['ai_photo', 'import', 'import'])
    expect(totals.food.count).toBe(3)
    const { items } = await app.ask(bodyWeights.list, { query: { from: DATE, to: DATE } })
    expect(items.map(({ weightKg }) => weightKg)).toEqual([63.4])
    // and what reads the settings and the entries has an answer
    await app.ask(energy.get, { query: { date: DATE } })
  })

  it('whose recipes knew no recipes in them', async () => {
    const { recipeIngredients = [] } = file
    await takeIn({ recipeIngredients: recipeIngredients.map(({ ingredientRecipeId: _unknown, ...line }) => line) })
    const { recipe } = await app.ask(recipes.get, { params: { id: made.recipe } })
    expect(recipe.ingredients.map(({ amount, ingredientRecipeId }) => [amount, ingredientRecipeId])).toEqual([
      [200, null],
      [50, null],
    ])
  })
})
