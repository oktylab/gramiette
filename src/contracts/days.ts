import { z } from 'zod'
import { LETTERS } from '@/config/limits'
import { endpoint } from '@/core/endpoint'
import { DAY_STATUSES, DAY_TAGS, DayInfo } from '@/domain/dayInfo'
import { CalendarDay } from '@/domain/days'
import { DayRange } from './fields'

const ByDate = z.object({ date: CalendarDay })

export const ListedDay = z.object({ date: CalendarDay, ...DayInfo.shape })

export type ListedDay = z.infer<typeof ListedDay>

export const DayInput = z
  .object({
    status: z.enum(DAY_STATUSES).nullable(),
    tags: z
      .array(z.enum(DAY_TAGS))
      .max(DAY_TAGS.length)
      .transform((sent) => DAY_TAGS.filter((tag) => sent.includes(tag))),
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
