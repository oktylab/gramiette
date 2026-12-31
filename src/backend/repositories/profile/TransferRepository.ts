import { PERSONAL_KINDS, type PersonalKind } from '@/shared/enums/dataFiles'
import { asc, eq, getTableColumns, inArray, or } from 'drizzle-orm'
import type { PgColumn, PgTable } from 'drizzle-orm/pg-core'
import { ROWS_PER_INSERT } from '@/backend/config/profile/dataFiles'
import { AppError } from '@/shared/core/errors'
import { Repository } from '@/backend/core/Repository'
import { type FileKind, type FileRow } from '@/backend/schemas/profile/dataFile'
import { activities } from '@/backend/database/tables/activities'
import { diaryEntries } from '@/backend/database/tables/diaryEntries'
import { foods, type FoodRow } from '@/backend/database/tables/foods'
import { keptFoods } from '@/backend/database/tables/keptFoods'
import { photos } from '@/backend/database/tables/photos'
import { records } from '@/backend/database/tables/records'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class TransferRepository extends Repository {
  private readonly personal = {
    records,
    diaryEntries,
    keptFoods,
    photos,
    activities,
  } satisfies Record<PersonalKind, PgTable>

  private readonly tables: Record<FileKind, PgTable> = {
    ...this.personal,
    foods,
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  list(kind: PersonalKind, userId: string): Promise<FileRow[]> {
    const table = this.personal[kind]
    const columns: Record<string, PgColumn> = getTableColumns(table)
    const order = ['date', 'createdAt', 'id', 'foodId'].flatMap((name) => (columns[name] ? [asc(columns[name])] : []))
    const own = Object.entries(columns).filter(([name, { generated }]) => name !== 'userId' && !generated)
    return this.db
      .select(Object.fromEntries(own))
      .from(table)
      .where(this.rowsOf(userId, table))
      .orderBy(...order)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  listFoods(userId: string, ids: string[]): Promise<FoodRow[]> {
    const taken = or(inArray(foods.id, ids), eq(foods.createdBy, userId))
    return this.db.select().from(foods).where(taken)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async remove(userId: string): Promise<void> {
    for (const table of PERSONAL_KINDS.map((kind) => this.personal[kind]).reverse())
      await this.db.delete(table).where(this.rowsOf(userId, table))
    await this.db.delete(foods).where(eq(foods.createdBy, userId))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async add(kind: FileKind, rows: FileRow[]): Promise<void> {
    const table: PgTable = this.tables[kind]
    const values = rows.map((row) => this.toColumns(kind, table, row))
    for (let i = 0; i < values.length; i += ROWS_PER_INSERT)
      await this.db.insert(table).values(values.slice(i, i + ROWS_PER_INSERT))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private toColumns(kind: string, table: PgTable, row: FileRow): FileRow {
    const columns = Object.entries(getTableColumns(table)).filter(([name]) => row[name] !== undefined)
    return Object.fromEntries(
      columns.map(([name, column]) => [name, this.toValue(`${kind}.${name}`, column, row[name])]),
    )
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private toValue(name: string, column: PgColumn, value: unknown): unknown {
    const refusal = new AppError('bad_export', `${name} is not valid`)
    if (value === null) {
      if (column.notNull) throw refusal
      return null
    }
    if (column.dataType === 'date') {
      const date = new Date(typeof value === 'string' ? value : NaN)
      if (Number.isNaN(date.getTime())) throw refusal
      return date
    }
    if (column.dataType === 'custom') return value
    if (typeof value !== column.dataType) throw refusal
    if (column.enumValues?.length && !column.enumValues.some((one) => one === value)) throw refusal
    return value
  }
}
