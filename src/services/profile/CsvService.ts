import { CsvKind } from '@/contracts/dataFiles'
import { AppError } from '@/core/errors'
import { Service } from '@/core/Service'
import { MeasurementRepository } from '@/repositories/body/MeasurementRepository'
import { WeightRepository } from '@/repositories/body/WeightRepository'
import { DayRepository } from '@/repositories/days/DayRepository'
import { EntryRepository } from '@/repositories/diary/EntryRepository'
import { IntakeRepository } from '@/repositories/supplements/IntakeRepository'
import { nutrientColumns } from '@/rules/csv/nutrientColumns'
import { type Cell, toCsv } from '@/rules/csv/toCsv'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// One kind of record as a table for a spreadsheet.
export class CsvService extends Service {
  private readonly diary = this.scope.use(EntryRepository)
  private readonly weights = this.scope.use(WeightRepository)
  private readonly intakes = this.scope.use(IntakeRepository)
  private readonly measurements = this.scope.use(MeasurementRepository)
  private readonly days = this.scope.use(DayRepository)

  private readonly tables: Record<CsvKind, (userId: string) => Promise<Cell[][]>> = {
    diary: (userId) => this.diaryTable(userId),
    weights: (userId) => this.weightTable(userId),
    intakes: (userId) => this.intakeTable(userId),
    measurements: (userId) => this.measurementTable(userId),
    days: (userId) => this.dayTable(userId),
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async export(userId: string, kind: string): Promise<string> {
    const known = CsvKind.safeParse(kind)
    if (!known.success) throw new AppError('bad_kind', `kind must be one of ${CsvKind.options.join(', ')}`)
    // the mark at the start tells spreadsheet programs that this is UTF-8
    return `\uFEFF${toCsv(await this.tables[known.data](userId))}`
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async weightTable(userId: string): Promise<Cell[][]> {
    const rows = await this.weights.all(userId)
    return [
      ['date', 'weight_kg', 'note', 'source'],
      ...rows.map(({ date, weightKg, note, sourceApp }) => [date, weightKg, note, sourceApp]),
    ]
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async measurementTable(userId: string): Promise<Cell[][]> {
    const rows = await this.measurements.all(userId)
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
  private async dayTable(userId: string): Promise<Cell[][]> {
    const rows = await this.days.all(userId)
    return [
      ['date', 'status', 'tags', 'note'],
      ...rows.map(({ date, status, tags, note }) => [date, status, tags.join(' '), note]),
    ]
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async intakeTable(userId: string): Promise<Cell[][]> {
    const rows = await this.intakes.all(userId)
    const { heads, cells } = nutrientColumns(rows.map(({ nutrients }) => nutrients))
    return [
      ['date', 'taken_at', 'supplement', 'servings', 'scheduled_time', ...heads],
      ...rows.map(({ date, takenAt, snapshot, servings, scheduledTime, nutrients }) => [
        date,
        takenAt.toISOString(),
        snapshot.name,
        servings,
        scheduledTime,
        ...cells(nutrients),
      ]),
    ]
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async diaryTable(userId: string): Promise<Cell[][]> {
    const rows = await this.diary.all(userId)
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
