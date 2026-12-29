import { z } from 'zod'
import { endpoint } from '@/core/endpoint'
import { TARGET_SOURCES } from '@/domain/targets'
import { CalendarDay } from './common'
import { MacroTargets } from './macroTargets'

export const Targets = z.object({
  id: z.guid(),
  userId: z.guid(),
  effectiveFrom: CalendarDay,
  targets: MacroTargets,
  source: z.enum(TARGET_SOURCES),
  createdAt: z.iso.datetime(),
})
export type Targets = z.infer<typeof Targets>

export const DayTargets = z.object({
  /** what counts on that day, with what its weekday has more or less */
  current: MacroTargets.nullable(),
  /** as they were set */
  base: MacroTargets.nullable(),
  /** kcal that this weekday is over or under them */
  delta: z.number(),
  history: z.array(Targets),
})
export type DayTargets = z.infer<typeof DayTargets>

const upTo = (most: number): z.ZodOptional<z.ZodNumber> => z.number().min(0).max(most).optional()

export const TargetsInput = z.object({
  effectiveFrom: CalendarDay,
  targets: z.object({
    energy: upTo(20000),
    protein: upTo(1000),
    carbohydrate: upTo(2000),
    fat: upTo(1000),
    fibre: upTo(300),
    sugars: upTo(1000),
    saturatedFat: upTo(500),
    sodium: upTo(20000),
    water: upTo(10000),
  }),
  /** typed by hand when left out */
  source: z.enum(TARGET_SOURCES).optional(),
})
export type TargetsInput = z.infer<typeof TargetsInput>

export const targets = {
  get: endpoint({
    method: 'GET',
    path: '/api/v1/me/targets',
    // required, because the engine knows only UTC and would take yesterday for today around midnight
    query: z.object({ date: CalendarDay }),
    answer: DayTargets,
    errors: ['invalid_input'],
  }),
  save: endpoint({
    method: 'PUT',
    path: '/api/v1/me/targets',
    body: TargetsInput,
    answer: z.object({ target: Targets }),
    errors: ['invalid_json', 'invalid_input'],
  }),
}
