import type { DiaryEntryRow } from '@/backend/database/tables/diaryEntries'
import { DRINKS_SLOT } from '@/shared/config/settings/meals'
import type { DayEntry, DiaryDay } from '@/shared/schemas/diary/diary'
import { Service } from '@/backend/core/Service'
import type { Profile } from '@/backend/database/tables/profiles'
import { EntryRepository } from '@/backend/repositories/diary/EntryRepository'
import { FoodRepository } from '@/backend/repositories/foods/FoodRepository'
import { foodIcons } from '@/shared/calculations/foods/FoodIcons'
import { mealsOfDay, totalsOf } from '@/backend/utils/diary/dayTotals'
import { volumeMl, waterMl } from '@/backend/utils/diary/water'
import { DayService } from '@/backend/services/diary/DayService'
import { EntryService } from './EntryService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class DiaryService extends Service {
  private readonly entries = this.scope.use(EntryRepository)
  private readonly entryService = this.scope.use(EntryService)
  private readonly foods = this.scope.use(FoodRepository)
  private readonly days = this.scope.use(DayService)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async get({ id: userId, settings }: Profile, date: string): Promise<DiaryDay> {
    const entries = await this.withPictures(await this.entries.listOfDay(userId, date))
    const drinks = entries.filter((entry) => entry.mealSlot === DRINKS_SLOT)
    const withMeals = entries.filter((entry) => entry.mealSlot !== DRINKS_SLOT)
    return {
      date,
      meals: mealsOfDay(settings.mealSlots, entries),
      drinks: {
        entries: drinks.map((entry) => ({ ...entry, ml: Math.round(volumeMl(entry)) })),
        ml: this.waterIn(entries),
        mealMl: this.waterIn(withMeals),
        subtotal: totalsOf(drinks),
      },
      totals: totalsOf(entries),
      day: await this.days.get(userId, date),
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async withPictures(rows: DiaryEntryRow[]): Promise<DayEntry[]> {
    const pictures = await this.foods.picturesOf(rows.flatMap(({ foodId }) => foodId ?? []))
    return rows.map((row) => {
      const {
        imageUrl = row.snapshot.imageUrl ?? null,
        imageLicense = null,
        icon = row.snapshot.icon ?? foodIcons.of(row.name),
      } = pictures.get(row.foodId ?? '') ?? {}
      return { ...this.entryService.toEntry(row), imageUrl, imageLicense, icon }
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private waterIn(entries: Parameters<typeof waterMl>[0][]): number {
    return Math.round(entries.reduce((sum, entry) => sum + waterMl(entry), 0))
  }
}
