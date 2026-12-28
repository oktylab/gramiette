import { APP } from '@/config/app'
import { APP_SETTINGS } from '@/config/settings/app'
import { ExportFile, type Imported, PersonalRows, Rows } from '@/contracts/dataFiles'
import { ProfileInput } from '@/contracts/profile'
import { DriStartService } from '@/services/energy/DriStartService'
import { z } from 'zod'
import { AppError } from '@/core/errors'
import { Service } from '@/core/Service'
import { PERSONAL_KINDS, type Row } from '@/domain/dataFile'
import type { NewProfile, Profile } from '@/models/profiles'
import { ProfileRepository } from '@/repositories/profile/ProfileRepository'
import { TransferRepository } from '@/repositories/profile/TransferRepository'
import { RecipeRepository } from '@/repositories/recipes/RecipeRepository'
import { foodIcon } from '@/rules/foods/foodIcon'
import { hasLoop } from '@/rules/meals/recipeTree'
import { swapIds } from '@/rules/swapIds'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Everything the person put in, as one file that other programs can read, and back in on another phone. That phone has
// the shared foods and supplements under other ids, so the file brings every one its rows point to.
export class TransferService extends Service {
  private readonly transfer = this.scope.use(TransferRepository)
  private readonly profiles = this.scope.use(ProfileRepository)
  private readonly recipes = this.scope.use(RecipeRepository)
  private readonly driStart = this.scope.use(DriStartService)

  // What the file does not say about the person is not known: what this phone has does not stand in.
  private readonly noFacts = {
    displayName: '',
    sex: null,
    calcAs: null,
    birthYear: null,
    heightCm: null,
    everyday: null,
    activityFactor: null,
    trainingDays: null,
    measuredRestingKcal: null,
    lifeStage: 'none',
  } as const

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async export(user: Profile): Promise<ExportFile> {
    // every kind, still empty
    const rows = PersonalRows.parse({})
    for (const kind of PERSONAL_KINDS) rows[kind] = await this.transfer.rows(kind, user.id)
    const recipeIngredients = await this.recipes.lines(this.idsIn(rows.recipes, 'id'))
    const inMeals = rows.savedMeals.flatMap(({ items }) => Rows.parse(items))
    const withFood = [...rows.diaryEntries, ...recipeIngredients, ...rows.favouriteFoods, ...rows.userServings]
    const foods = await this.transfer.foods(user.id, this.idsIn([...withFood, ...inMeals], 'foodId'))
    const withSupplement = [...rows.userSupplements, ...rows.supplementIntakes]
    const supplements = await this.transfer.supplements(user.id, this.idsIn(withSupplement, 'supplementId'))

    const { id: _id, createdAt, updatedAt: _updatedAt, settings, ...profile } = user
    return {
      format: `${APP.id}-export`,
      version: 1,
      exportedAt: new Date().toISOString(),
      profile: { ...profile, settings: APP_SETTINGS.changed(settings), createdAt },
      foods: foods.map(({ food: { createdBy, importRunId: _run, ...food }, barcodes }) => ({
        ...food,
        own: createdBy === user.id,
        barcodes,
      })),
      supplements: supplements.map(({ supplement: { ownerId, ...supplement }, ingredients }) => ({
        ...supplement,
        own: ownerId === user.id,
        ingredients,
      })),
      ...rows,
      recipeIngredients,
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Replaces what the person has here. All or nothing: a file that does not fit leaves this phone as it was.
  async import(userId: string, input: unknown): Promise<Imported> {
    const read = ExportFile.safeParse(input)
    if (!read.success) throw this.refusal(`That file is not a ${APP.name} export`)
    const file = read.data
    const uses = file.recipeIngredients.flatMap(({ recipeId: outer, ingredientRecipeId: inner }) =>
      inner ? [{ outer, inner }] : [],
    )
    if (hasLoop(uses)) throw this.refusal('a recipe in the file contains itself')
    const { profile, ignored } = this.readProfile(file.profile)
    const isFromDri = this.startsFromDri(file.profile.settings)

    try {
      return await this.transaction(async (tx) => {
        await tx.transfer.clear(userId)
        const moved = new Map([
          ...(await tx.takeFoods(userId, file.foods)),
          ...(await tx.takeSupplements(userId, file.supplements)),
        ])
        const here = (row: Row): Row => swapIds(row, moved)
        const imported: Imported['imported'] = {
          foods: file.foods.filter(({ own }) => own).length,
          supplements: file.supplements.filter(({ own }) => own).length,
        }
        for (const kind of PERSONAL_KINDS) {
          const rows = file[kind].map((row) => ({ ...here(row), userId }))
          await tx.transfer.add(kind, rows)
          imported[kind] = rows.length
          if (kind !== 'recipes') continue
          await tx.transfer.add('recipeIngredients', file.recipeIngredients.map(here))
          imported.recipeIngredients = file.recipeIngredients.length
        }
        const user = await tx.profiles.update(userId, profile)
        if (isFromDri) await tx.driStart.keepBurn(user)
        return { imported, ignored }
      })
    } catch (error) {
      if (this.isBadRow(error)) throw this.refusal('the records in the file do not fit together')
      throw error
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // One by one: what another version renamed, dropped or gave other limits is left out and named, instead of the whole
  // diary being refused.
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
      profile: { ...this.noFacts, ...facts, settings, ...(createdAt && { createdAt }) },
      ignored: [...ignored, ...dropped.map((name) => `settings.${name}`)],
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Only those this phone does not have. Answers the id here of each it has under another one.
  private async takeFoods(userId: string, foods: ExportFile['foods']): Promise<Map<string, string>> {
    const moved = new Map<string, string>()
    for (const { own, barcodes, ...food } of foods) {
      const there = await this.transfer.foodId(food.source, food.sourceId)
      if (there) moved.set(food.id, there)
      else {
        const icon = food.icon ?? foodIcon(food.name, food.category)
        await this.transfer.add('foods', [{ ...food, icon, importRunId: null, createdBy: own ? userId : null }])
        await this.transfer.addBarcodes(food.id, barcodes)
      }
    }
    return moved
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async takeSupplements(userId: string, supplements: ExportFile['supplements']): Promise<Map<string, string>> {
    const moved = new Map<string, string>()
    for (const { own, ingredients, ...supplement } of supplements) {
      const there = await this.transfer.supplementId(supplement.source, supplement.sourceId)
      if (there) moved.set(supplement.id, there)
      else {
        await this.transfer.add('supplements', [{ ...supplement, ownerId: own ? userId : null }])
        const lines = ingredients.map(({ id: _id, ...line }) => ({ ...line, supplementId: supplement.id }))
        await this.transfer.add('supplementIngredients', lines)
      }
    }
    return moved
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Settings of an older backup whose first estimate came from the DRI equations.
  private startsFromDri(settings: unknown): boolean {
    return z.object({ energyModel: z.object({ startFrom: z.literal('dri2023') }) }).safeParse(settings).success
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
  // A value or a link the database refuses, which is the file's fault too: Postgres' error classes 22 and 23.
  private isBadRow(error: unknown): boolean {
    const cause = error instanceof Error ? error.cause : null
    return [error, cause].some((one) => one instanceof Error && 'code' in one && /^2[23]/.test(String(one.code)))
  }
}
