import type { DayEntry, DiaryDay } from '@/contracts/diary'
import type { Intake } from '@/contracts/intakes'
import { Service } from '@/core/Service'
import type { DiaryEntry } from '@/models/diaryEntries'
import type { Profile } from '@/models/profiles'
import { EntryRepository } from '@/repositories/diary/EntryRepository'
import { FoodRepository } from '@/repositories/foods/FoodRepository'
import { foodIcon } from '@/rules/foods/foodIcon'
import { totalsOf, withSupplements } from '@/rules/meals/dayTotals'
import { mealsOfDay } from '@/rules/meals/mealsOfDay'
import { DRINKS_SLOT, volumeMl, waterMl } from '@/rules/meals/water'
import { DayService } from '@/services/days/DayService'
import { IntakeService } from '@/services/supplements/IntakeService'
import { EntryService } from './EntryService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class DiaryService extends Service {
  private readonly entries = this.scope.use(EntryRepository)
  private readonly entryService = this.scope.use(EntryService)
  private readonly intakes = this.scope.use(IntakeService)
  private readonly foods = this.scope.use(FoodRepository)
  private readonly days = this.scope.use(DayService)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async day({ id: userId, settings }: Profile, date: string): Promise<DiaryDay> {
    const entries = await this.withPictures(await this.entries.ofDay(userId, date))
    const drinks = entries.filter((entry) => entry.mealSlot === DRINKS_SLOT)
    const withMeals = entries.filter((entry) => entry.mealSlot !== DRINKS_SLOT)
    const intakes = await this.intakes.day(userId, date)
    const counted = intakes.filter((intake) => intake.countsTowardTotals)
    const food = totalsOf(entries)
    const supplements = totalsOf(counted)
    return {
      date,
      meals: mealsOfDay(settings.mealSlots, entries),
      drinks: {
        entries: drinks.map((entry) => ({ ...entry, ml: Math.round(volumeMl(entry)) })),
        ml: this.waterIn(entries),
        mealMl: this.waterIn(withMeals),
        subtotal: totalsOf(drinks),
      },
      supplementIntakes: intakes,
      totals: { food, supplements, combined: withSupplements(food, supplements) },
      possibleDoubleCount: await this.loggedAsFood(counted, entries),
      day: await this.days.get(userId, date),
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async withPictures(rows: DiaryEntry[]): Promise<DayEntry[]> {
    const pictures = await this.foods.picturesOf(rows.flatMap(({ foodId }) => foodId ?? []))
    return rows.map((row) => {
      const {
        // a quick entry has no food, and keeps its photo itself
        imageUrl = row.snapshot.imageUrl ?? null,
        imageLicense = null,
        icon = foodIcon(row.name),
      } = pictures.find(({ id }) => id === row.foodId) ?? {}
      return { ...this.entryService.toEntry(row), imageUrl, imageLicense, icon }
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private waterIn(entries: Parameters<typeof waterMl>[0][]): number {
    return Math.round(entries.reduce((sum, entry) => sum + waterMl(entry), 0))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The same product as a food and as a supplement on one day is probably counted twice.
  private async loggedAsFood(intakes: Intake[], entries: { foodId: string | null }[]): Promise<string[]> {
    const barcodes = await this.foods.barcodesOf(entries.flatMap(({ foodId }) => foodId ?? []))
    return intakes.filter(({ snapshot }) => snapshot.barcode && barcodes.includes(snapshot.barcode)).map(({ id }) => id)
  }
}
