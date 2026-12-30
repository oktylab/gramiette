import { and, between, eq, isNull, or, sql, type SQL } from 'drizzle-orm'
import type { AnyPgColumn } from 'drizzle-orm/pg-core'
import { foods } from './foods'

type Persons = Record<'userId', AnyPgColumn>

export const rowsOf = (userId: string, table: Persons): SQL => eq(table.userId, userId)

export const rowOf = (userId: string, table: Persons & Record<'id', AnyPgColumn>, id: string): SQL | undefined =>
  and(rowsOf(userId, table), eq(table.id, id))

export const daysOf = (
  userId: string,
  table: Persons & Record<'date', AnyPgColumn>,
  from: string,
  to: string,
): SQL | undefined => and(rowsOf(userId, table), between(table.date, from, to))

export const visibleFood = (userId: string): SQL | undefined => or(isNull(foods.createdBy), eq(foods.createdBy, userId))

export const listedFood = (userId: string): SQL | undefined => and(visibleFood(userId), isNull(foods.archivedAt))

export function contains(column: AnyPgColumn, words: string): SQL {
  const literal = words.replaceAll(/[%_\\]/g, (sign) => `\\${sign}`)
  return sql`${column} like ${`%${literal}%`}`
}
