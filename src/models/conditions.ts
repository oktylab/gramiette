import { and, between, eq, isNull, or, type SQL, sql } from 'drizzle-orm'
import type { AnyPgColumn } from 'drizzle-orm/pg-core'
import { foods } from './foods'
import { supplements } from './supplements'

type Persons = Record<'userId', AnyPgColumn>

export const rowsOf = (userId: string, table: Persons): SQL => eq(table.userId, userId)

// None when the row is somebody else's.
export const rowOf = (userId: string, table: Persons & Record<'id', AnyPgColumn>, id: string): SQL | undefined =>
  and(rowsOf(userId, table), eq(table.id, id))

// With the first and the last day.
export const daysOf = (
  userId: string,
  table: Persons & Record<'date', AnyPgColumn>,
  from: string,
  to: string,
): SQL | undefined => and(rowsOf(userId, table), between(table.date, from, to))

// Everybody's, and the person's own.
const openTo = (userId: string, owner: AnyPgColumn): SQL | undefined => or(isNull(owner), eq(owner, userId))

export const visibleSupplement = (userId: string): SQL | undefined => openTo(userId, supplements.ownerId)

// With an own food that was deleted: days and recipes still point to it.
export const visibleFood = (userId: string): SQL | undefined => openTo(userId, foods.createdBy)

export const listedFood = (userId: string): SQL | undefined => and(visibleFood(userId), isNull(foods.archivedAt))

// % and _ stand for themselves.
export function contains(column: AnyPgColumn, words: string): SQL {
  const literal = words.replaceAll(/[%_\\]/g, (sign) => `\\${sign}`)
  return sql`${column} like ${`%${literal}%`}`
}
