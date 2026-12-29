import { z } from 'zod'
import { LETTERS } from '@/config/letters'
import { endpoint } from '@/core/endpoint'
import { DAY_STATUSES, DAY_TAGS } from '@/domain/dayInfo'
import { CalendarDay, DayRange } from './common'

const ByDate = z.object({ date: CalendarDay })

export const DayInfo = z.object({
  /** null: nobody said, so the app judges by what is in the day */
  status: z.enum(DAY_STATUSES).nullable(),
  tags: z.array(z.enum(DAY_TAGS)),
  note: z.string().nullable(),
})
export type DayInfo = z.infer<typeof DayInfo>

export const ListedDay = z.object({ date: CalendarDay, ...DayInfo.shape })
export type ListedDay = z.infer<typeof ListedDay>

// Only what is sent changes.
export const DayInput = z
  .object({
    status: z.enum(DAY_STATUSES).nullable(),
    tags: z
      .array(z.enum(DAY_TAGS))
      .max(DAY_TAGS.length)
      .transform((sent) => DAY_TAGS.filter((tag) => sent.includes(tag))),
    /** an empty text removes the note */
    note: z.string().trim().max(LETTERS.dayNote).nullable(),
  })
  .partial()
  .strict()
export type DayInput = z.infer<typeof DayInput>

export const days = {
  list: endpoint({
    method: 'GET',
    path: '/api/v1/days',
    query: DayRange,
    queryRefusal: 'invalid_range',
    answer: z.object({ items: z.array(ListedDay) }),
    errors: ['invalid_range'],
  }),
  get: endpoint({
    method: 'GET',
    path: '/api/v1/days/[date]',
    params: ByDate,
    paramsRefusal: 'invalid_input',
    answer: z.object({ day: DayInfo }),
    errors: ['invalid_input'],
  }),
  save: endpoint({
    method: 'PUT',
    path: '/api/v1/days/[date]',
    params: ByDate,
    paramsRefusal: 'invalid_input',
    body: DayInput,
    answer: z.object({ day: DayInfo }),
    errors: ['invalid_json', 'invalid_input'],
  }),
}
