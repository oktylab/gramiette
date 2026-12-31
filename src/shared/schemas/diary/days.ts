import { z } from 'zod'
import { LETTERS } from '@/shared/config/foods/limits'
import { endpoint } from '@/shared/core/endpoint'
import { DAY_STATUSES, DAY_TAGS } from '@/shared/enums/days'
import { DayRange, CalendarDay } from '@/shared/schemas/profile/fields'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const DayInfo = z.object({
  status: z.enum(DAY_STATUSES).nullable(),
  tags: z.array(z.enum(DAY_TAGS)),
  note: z.string().nullable(),
})

export type DayInfo = z.infer<typeof DayInfo>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const ListedDay = z.object({ date: CalendarDay, ...DayInfo.shape })

export type ListedDay = z.infer<typeof ListedDay>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const DayInput = z.strictObject({
  status: z.enum(DAY_STATUSES).nullable().exactOptional(),
  tags: z
    .array(z.enum(DAY_TAGS))
    .max(DAY_TAGS.length)
    .transform((sent) => DAY_TAGS.filter((tag) => sent.includes(tag)))
    .exactOptional(),
  note: z.string().trim().max(LETTERS.dayNote).nullable().exactOptional(),
})

export type DayInput = z.infer<typeof DayInput>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
    params: z.object({ date: CalendarDay }),
    paramsRefusal: 'invalid_input',
    answer: z.object({ item: DayInfo }),
    errors: ['invalid_input'],
  }),
  change: endpoint({
    method: 'PATCH',
    path: '/api/v1/days/[date]',
    params: z.object({ date: CalendarDay }),
    paramsRefusal: 'invalid_input',
    body: DayInput,
    answer: z.object({ item: DayInfo }),
    errors: ['invalid_json', 'invalid_input'],
  }),
}
