import { diaryEntries } from '@/contracts/diaryEntries'
import { recipes } from '@/contracts/recipes'
import type { Sent } from '@/core/endpoint'
import type { T } from '@/i18n'
import { ask } from '@/page/api/ask'
import { makeChange } from '@/page/api/makeChange'
import { haptic } from '@/page/native/haptics'

export interface Where {
  date: string
  meal: string
}

export type NewEntry = Sent<typeof diaryEntries.add>['body']
export type EntrySource = NonNullable<NewEntry['sourceKind']>

interface Said {
  /** what was logged */
  about: string
  /** and where */
  done: string
}

// Writes something into the diary and answers the ids of its entries.
export type LogCall = () => Promise<string[]>

export const entryCall =
  (body: NewEntry): LogCall =>
  async () => [(await ask(diaryEntries.add, { body })).entry.id]

// One portion of a recipe, a line for each food in it.
export const splitCall =
  (id: string, { date, meal }: Where): LogCall =>
  async () => {
    const { entries } = await ask(recipes.logFoods, { params: { id }, body: { date, mealSlot: meal } })
    return entries.map((entry) => entry.id)
  }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// With one message for all of it and one way back. Answers whether it worked.
export async function logCalls(calls: LogCall[], said: Said, t: T): Promise<boolean> {
  // With the finger, not with the database.
  haptic()
  const isLogged = await makeChange(
    { changed: diaryEntries, work: () => runInOrder(calls), ...said, undo: removeEntries },
    t,
  )
  if (!isLogged) haptic('failed')
  return isLogged
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// When one fails those before it are taken back, so that trying again adds nothing twice.
async function runInOrder(calls: LogCall[]): Promise<string[]> {
  const ids: string[] = []
  try {
    for (const call of calls) ids.push(...(await call()))
  } catch (error) {
    await removeEntries(ids).catch(() => undefined)
    throw error
  }
  return ids
}

const removeEntries = (ids: string[]): Promise<unknown> =>
  Promise.all(ids.map((id) => ask(diaryEntries.remove, { params: { id } })))
