import { CSV_KINDS, type CsvKind } from '@/shared/enums/dataFiles'
import type { DayRange } from '@/shared/schemas/profile/fields'
import type { FilledDay } from '@/shared/schemas/profile/dataFiles'
import { AppError } from '@/shared/core/errors'
import { Service } from '@/backend/core/Service'
import { MEASURE_KINDS } from '@/shared/enums/body'
import { EntryRepository } from '@/backend/repositories/diary/EntryRepository'
import { RecordRepository } from '@/backend/repositories/profile/RecordRepository'
import { type Cell, nutrientColumns, toCsv } from '@/backend/utils/profile/toCsv'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class CsvService extends Service {
  private readonly diary = this.scope.use(EntryRepository)
  private readonly records = this.scope.use(RecordRepository)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async export(userId: string, kind: string, days: DayRange): Promise<string> {
    const known = CSV_KINDS.find((one) => one === kind)
    if (!known) throw new AppError('bad_kind', `kind must be one of ${CSV_KINDS.join(', ')}`)
    const tables: Record<CsvKind, () => Promise<Cell[][]>> = {
      diary: () => this.diaryTable(userId, days),
      weights: () => this.weightTable(userId, days),
      measurements: () => this.measurementTable(userId, days),
      days: () => this.dayTable(userId, days),
    }
    return `\uFEFF${toCsv(await tables[known]())}`
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  filledDays(userId: string, kind: CsvKind): Promise<FilledDay[]> {
    const tables: Record<CsvKind, () => Promise<FilledDay[]>> = {
      diary: () => this.diary.filledDays(userId),
      weights: () => this.records.filledDays(userId, ['weight']),
      measurements: () => this.records.filledDays(userId, MEASURE_KINDS),
      days: () => this.records.filledDays(userId, ['day']),
    }
    return tables[kind]()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async weightTable(userId: string, days: DayRange): Promise<Cell[][]> {
    const rows = await this.records.list(userId, ['weight'], days)
    return [
      ['date', 'weight_kg', 'note', 'source'],
      ...rows.map(({ date, value, note, sourceApp }) => [date, value, note, sourceApp]),
    ]
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async measurementTable(userId: string, days: DayRange): Promise<Cell[][]> {
    const rows = await this.records.list(userId, MEASURE_KINDS, days)
    return [
      ['date', 'kind', 'value', 'unit', 'source'],
      ...rows.map(({ date, kind, value, sourceApp }) => [
        date,
        kind,
        value,
        kind === 'bodyFat' ? '%' : 'cm',
        sourceApp,
      ]),
    ]
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async dayTable(userId: string, days: DayRange): Promise<Cell[][]> {
    const rows = await this.records.list(userId, ['day'], days)
    return [
      ['date', 'status', 'tags', 'note'],
      ...rows.map(({ date, status, tags, note }) => [date, status, tags.join(' '), note]),
    ]
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async diaryTable(userId: string, days: DayRange): Promise<Cell[][]> {
    const rows = await this.diary.list(userId, days)
    const { heads, cells } = nutrientColumns(rows.map(({ nutrients }) => nutrients))
    return [
      ['date', 'meal', 'name', 'brand', 'amount', 'unit', 'grams_or_ml', 'estimated', ...heads],
      ...rows.map((entry) => [
        entry.date,
        entry.mealSlot,
        entry.name,
        entry.brand,
        entry.amount,
        this.unitOf(entry.unit, entry.snapshot.servings),
        entry.equivalentQuantity,
        entry.estimated,
        ...cells(entry.nutrients),
      ]),
    ]
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private unitOf(unit: string, servings: { id: string; label: string }[]): string {
    if (!unit.startsWith('serving:')) return unit
    return servings.find(({ id }) => unit === `serving:${id}`)?.label ?? 'serving'
  }
}
