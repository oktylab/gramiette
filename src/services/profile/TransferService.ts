import type { z } from 'zod'
import { APP } from '@/config/app'
import { NO_FACTS } from '@/config/dataFiles'
import { APP_SETTINGS } from '@/config/settings/app'
import { ExportFile, FirstExportFile, type Imported, PersonalRows } from '@/contracts/dataFiles'
import { ProfileInput } from '@/contracts/profile'
import { AppError } from '@/core/errors'
import { Service } from '@/core/Service'
import { PERSONAL_KINDS, type Row } from '@/domain/dataFile'
import type { NewProfile, Profile } from '@/models/profiles'
import { ProfileRepository } from '@/repositories/profile/ProfileRepository'
import { TransferRepository } from '@/repositories/profile/TransferRepository'
import { swapIds } from '@/rules/files/swapIds'
import { foodIcon } from '@/rules/foods/foodIcon'
import { hasLoop, usesIn } from '@/rules/meals/recipeTree'
import { fromFirstFile } from '@/rules/older/firstFile'
import { OlderActivityService } from '@/services/activity/OlderActivityService'
import { OlderSettingsService } from './OlderSettingsService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class TransferService extends Service {
  private readonly transfer = this.scope.use(TransferRepository)
  private readonly profiles = this.scope.use(ProfileRepository)
  private readonly older = this.scope.use(OlderSettingsService)
  private readonly olderActivities = this.scope.use(OlderActivityService)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async export(user: Profile): Promise<ExportFile> {
    const rows = PersonalRows.parse({})
    for (const kind of PERSONAL_KINDS) rows[kind] = await this.transfer.rows(kind, user.id)
    const checked = { recipes: true, planDays: true, keptFoods: true, activities: true } as const
    const { recipes, planDays, keptFoods, activities } = ExportFile.pick(checked).parse(rows)
    const inRecipes = recipes.flatMap(({ ingredients }) => ingredients)
    const withFood = [...rows.diaryEntries, ...inRecipes, ...rows.keptFoods]
    const foods = await this.transfer.foods(user.id, this.idsIn(withFood, 'foodId'))

    const { id: _id, createdAt, updatedAt: _updatedAt, settings, recentSearches, ...profile } = user
    return {
      format: `${APP.id}-export`,
      version: 2,
      exportedAt: new Date().toISOString(),
      profile: { ...profile, settings: APP_SETTINGS.changed(settings), createdAt },
      foods: foods.map(({ createdBy, ...food }) => ({ ...food, own: createdBy === user.id })),
      ...rows,
      recipes,
      planDays,
      keptFoods,
      activities,
      recentSearches,
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async import(userId: string, input: unknown): Promise<Imported> {
    const file = this.read(input)
    if (hasLoop(usesIn(file.recipes))) throw this.refusal('a recipe in the file contains itself')
    if (file.recipes.some(({ servings }) => servings <= 0)) throw this.refusal('a recipe in the file has no portions')
    const { profile, ignored } = this.readProfile(file.profile)

    try {
      return await this.transaction(async (tx) => {
        await tx.transfer.clear(userId)
        const moved = await tx.takeFoods(userId, file.foods)
        const here = (row: Row): Row => swapIds(row, moved)
        const imported: Imported['imported'] = { foods: file.foods.filter(({ own }) => own).length }
        for (const kind of PERSONAL_KINDS) {
          const rows = file[kind].map((row) => ({ ...here(row), userId }))
          await tx.transfer.add(kind, rows)
          imported[kind] = rows.length
        }
        const user = await tx.profiles.update(userId, { ...profile, recentSearches: file.recentSearches })
        await tx.older.keep(user, file.profile.settings)
        await tx.olderActivities.convert()
        return { imported, ignored }
      })
    } catch (error) {
      if (this.isBadRow(error)) throw this.refusal('the records in the file do not fit together')
      throw error
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private read(input: unknown): ExportFile {
    const first = FirstExportFile.safeParse(input)
    const file = first.success ? this.ofToday(first.data) : this.known(ExportFile.safeParse(input))
    const foods = new Set(file.foods.map(({ id }) => id))
    const recipes = file.recipes.map((recipe) => ({
      ...recipe,
      ingredients: recipe.ingredients.map((line) =>
        line.foodId && !foods.has(line.foodId) ? { ...line, foodId: null } : line,
      ),
    }))
    return { ...file, recipes }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private ofToday(first: FirstExportFile): ExportFile {
    const { bodyReadings, diaryEntries, ...listed } = fromFirstFile(first)
    const lists = this.known(
      ExportFile.pick({ recipes: true, planDays: true, keptFoods: true, recentSearches: true }).safeParse(listed),
    )
    return { ...first, version: 2, bodyReadings, diaryEntries, activities: [], ...lists }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private known<T>(read: z.ZodSafeParseResult<T>): T {
    if (!read.success) throw this.refusal(`That file is not a ${APP.name} export`)
    return read.data
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private readProfile({ createdAt, settings: stored, ...given }: ExportFile['profile']): {
    profile: Partial<NewProfile>
    ignored: string[]
  } {
    const facts: ProfileInput = {}
    const ignored: string[] = []
    for (const [name, value] of Object.entries(given)) {
      const read = ProfileInput.safeParse({ [name]: value })
      if (read.success) Object.assign(facts, read.data)
      else ignored.push(name)
    }
    const { values: settings, dropped } = APP_SETTINGS.read(stored)
    return {
      profile: { ...NO_FACTS, ...facts, settings, ...(createdAt && { createdAt }) },
      ignored: [...ignored, ...dropped.map((name) => `settings.${name}`)],
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async takeFoods(userId: string, foods: ExportFile['foods']): Promise<Map<string, string>> {
    const moved = new Map<string, string>()
    for (const { own, ...food } of foods) {
      const there = await this.transfer.foodId(food.source, food.sourceId)
      if (there) moved.set(food.id, there)
      else {
        const icon = food.icon ?? foodIcon(food.name, food.category)
        await this.transfer.add('foods', [{ ...food, icon, createdBy: own ? userId : null }])
      }
    }
    return moved
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private idsIn(rows: Row[], name: string): string[] {
    return [...new Set(rows.map((row) => row[name]).filter((id) => typeof id === 'string'))]
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private refusal(why: string): AppError {
    return new AppError('bad_export', why)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private isBadRow(error: unknown): boolean {
    const cause = error instanceof Error ? error.cause : null
    return [error, cause].some((one) => one instanceof Error && 'code' in one && /^2[23]/.test(String(one.code)))
  }
}
