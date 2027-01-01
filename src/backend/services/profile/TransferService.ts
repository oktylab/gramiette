import type { FileRow, OpenedFile } from '@/backend/schemas/profile/dataFile'
import { PERSONAL_KINDS } from '@/shared/enums/dataFiles'
import { APP } from '@/shared/config/system/app'
import { NO_FACTS } from '@/backend/config/profile/dataFiles'
import { APP_SETTINGS } from '@/shared/config/settings/app'
import { ZodError } from 'zod'
import { ExportFile, type Imported, OlderExportFile, PersonalRows } from '@/shared/schemas/profile/dataFiles'
import { ProfileInput } from '@/shared/schemas/profile/profile'
import { ActivityInFile, RecordedInFile } from '@/backend/schemas/activity/activityData'
import { packsOfFile, recordedFromFile, recordedInFile } from '@/backend/utils/activity/recordedInFile'
import { ExportReading } from '@/backend/utils/profile/ExportReading'
import { RecordingRepository } from '@/backend/repositories/activity/RecordingRepository'
import type { RecordingPacks } from '@/shared/calculations/activity/recording/RecordingPacks'
import { eachLine } from '@/shared/utils/eachLine'
import { jsonRead } from '@/shared/utils/jsonRead'
import { isPacked } from '@/shared/utils/packed'
import { AppError } from '@/shared/core/errors'
import { Service } from '@/backend/core/Service'
import type { Profile, NewProfileRow } from '@/backend/database/tables/profiles'
import { ProfileRepository } from '@/backend/repositories/profile/ProfileRepository'
import { TransferRepository } from '@/backend/repositories/profile/TransferRepository'
import { FoodRepository } from '@/backend/repositories/foods/FoodRepository'
import { recipeRow } from '@/backend/utils/foods/recipeRow'
import { foodKey } from '@/backend/utils/foods/foodRow'
import { swapIds } from '@/backend/utils/profile/swapIds'
import { foodIcons } from '@/shared/calculations/foods/FoodIcons'
import { hasLoop, usesIn } from '@/backend/utils/foods/recipeTree'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class TransferService extends Service {
  private readonly transfer = this.scope.use(TransferRepository)
  private readonly recordings = this.scope.use(RecordingRepository)
  private readonly foods = this.scope.use(FoodRepository)
  private readonly profiles = this.scope.use(ProfileRepository)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async export(user: Profile): Promise<ExportFile> {
    const rows = PersonalRows.parse({})
    for (const kind of PERSONAL_KINDS) rows[kind] = await this.transfer.list(kind, user.id)
    const { keptFoods } = ExportFile.pick({ keptFoods: true }).parse(rows)
    const inRecipes = (await this.foods.listRecipes(user.id)).flatMap(({ recipe }) => recipe.ingredients)
    const withFood = [...rows.diaryEntries, ...inRecipes, ...rows.keptFoods]
    const foods = await this.transfer.listFoods(user.id, this.idsIn(withFood, 'foodId'))

    const { id: _id, createdAt, updatedAt: _updatedAt, settings, recentSearches, ...profile } = user
    return {
      format: `${APP.id}-export`,
      version: APP.exportVersion,
      exportedAt: new Date().toISOString(),
      profile: { ...profile, settings: APP_SETTINGS.changed(settings), createdAt },
      foods: foods.map(({ createdBy, ...food }) => ({ ...food, own: createdBy === user.id })),
      ...rows,
      keptFoods,
      activities: this.activitiesIn(rows.activities).map(recordedInFile),
      recentSearches,
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async import(userId: string, sent: Blob): Promise<Imported> {
    const { input, recordings } = await this.opened(sent)
    const file = this.read(input)
    if (hasLoop(usesIn(file.foods))) throw this.refusal('a recipe in the file contains itself')
    const { profile, ignored } = this.readProfile(file.profile)

    try {
      return await this.transaction(async (tx) => {
        await tx.transfer.remove(userId)
        await tx.recordings.remove(userId)
        const moved = await tx.takeFoods(userId, file.foods)
        const here = (row: FileRow): FileRow => swapIds(row, moved)
        const imported: Imported['imported'] = { foods: file.foods.filter(({ own }) => own).length }
        for (const kind of PERSONAL_KINDS) {
          const rows = file[kind].map((row) => ({ ...here(row), userId }))
          await tx.transfer.add(kind, rows)
          imported[kind] = rows.length
        }
        for (const { id, recording } of file.recorded)
          await tx.keep(userId, id, typeof recording === 'string' ? recordings.get(recording) : packsOfFile(recording))
        await tx.profiles.change(userId, { ...profile, recentSearches: file.recentSearches })
        return { imported, ignored }
      })
    } catch (error) {
      if (this.isBadRow(error)) throw this.refusal('the records in the file do not fit together')
      throw error
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async opened(sent: Blob): Promise<{ input: unknown; recordings: ExportReading['recordings'] }> {
    const reading = new ExportReading()
    const isZipped = await isPacked(sent)
    const lines = isZipped ? sent.stream().pipeThrough(new DecompressionStream('gzip')) : sent.stream()
    await eachLine(lines, reading.add).catch(() => {
      throw this.refusal('the file is cut off')
    })
    const input = jsonRead(reading.text())
    if (input === undefined) throw new AppError('invalid_json', 'The file must be JSON')
    return { input, recordings: reading.recordings }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async keep(userId: string, activityId: string, packs: RecordingPacks | undefined): Promise<void> {
    for (const [source, readings] of (await packs?.whole()) ?? [])
      await this.recordings.save({ userId, activityId, source, readings })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private read(input: unknown): OpenedFile {
    const { success, data: file } = ExportFile.safeParse(input)
    if (!success && OlderExportFile.safeParse(input).success)
      throw new AppError('older_version', `That export comes from an older version of ${APP.name}`)
    if (!success) throw this.refusal(`That file is not a ${APP.name} export`)
    const ids = new Set(file.foods.map(({ id }) => id))
    const foods = file.foods.map(({ recipe, ...food }) => {
      const ingredients = recipe?.ingredients.map((line) =>
        line.foodId && !ids.has(line.foodId) ? { ...line, foodId: null } : line,
      )
      return { ...food, recipe: recipe && ingredients ? { ...recipe, ingredients } : null }
    })
    const recorded = file.activities.flatMap((row) => RecordedInFile.safeParse(row).data ?? [])
    const activities = [...this.activitiesIn(file.activities), ...recorded.map(recordedFromFile)]
    return { ...file, foods, activities, recorded }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private activitiesIn(rows: unknown[]): FileRow[] {
    return rows.flatMap((row) => ActivityInFile.safeParse(row).data ?? [])
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private readProfile({ createdAt, settings: stored, ...given }: ExportFile['profile']): {
    profile: Partial<NewProfileRow>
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
    const there = new Map((await this.foods.stored(foods)).map((food) => [foodKey(food), food.id]))
    const moved = new Map<string, string>()
    const added: FileRow[] = []
    for (const { own, ...food } of foods) {
      const id = there.get(foodKey(food))
      if (id) moved.set(food.id, id)
      else {
        there.set(foodKey(food), food.id)
        added.push({
          ...food,
          icon: food.icon ?? foodIcons.of(food.name, food.category),
          ...(food.recipe && recipeRow({ ...food, recipe: food.recipe })),
          createdBy: own ? userId : null,
        })
      }
    }
    await this.transfer.add(
      'foods',
      added.map((food) => swapIds(food, moved)),
    )
    return moved
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private idsIn(rows: FileRow[], name: string): string[] {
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
    if (error instanceof ZodError) return true
    const cause = error instanceof Error ? error.cause : null
    return [error, cause].some((one) => one instanceof Error && 'code' in one && /^2[23]/.test(String(one.code)))
  }
}
