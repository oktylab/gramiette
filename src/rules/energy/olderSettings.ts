import { z } from 'zod'
import { MOST_KCAL_OFF } from '@/config/settings/weekdayKcal'
import { clamp } from '@/domain/numbers'

const DAYS = [0, 1, 2, 3, 4, 5, 6]
// Three quarters of the target stayed on a rest day.
const MOST_FROM_REST = 0.25

const Schedule = z.object({
  enabled: z.literal(true),
  source: z.enum(['weekdays', 'custom']).catch('weekdays'),
  weekdays: z.array(z.number()).catch([1, 3, 5]),
  extraKcal: z.number().catch(200),
  perDay: z.array(z.number()).length(DAYS.length).optional().catch(undefined),
})
type Schedule = z.infer<typeof Schedule>

const Older = z.object({
  energyModel: z
    .object({ startFrom: z.literal('dri2023') })
    .optional()
    .catch(undefined),
  dayTargets: Schedule.optional().catch(undefined),
  // what was switched off on Today, card by card
  today: z
    .object({ hidden: z.array(z.unknown()) })
    .optional()
    .catch(undefined),
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What stands in stored settings that this version keeps in another way.
export function olderSettings(stored: unknown): {
  isFromDri: boolean
  schedule: Schedule | null
  hidesCalories: boolean
} {
  const { energyModel, dayTargets, today } = Older.catch({}).parse(stored)
  return {
    isFromDri: energyModel !== undefined,
    schedule: dayTargets ?? null,
    hidesCalories: today?.hidden.includes('calories') ?? false,
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Training days, or an amount for each day, as an amount for each day: every weekday keeps the energy it had. Fixed days
// also said how often somebody trains.
export function weekOf(
  { source, weekdays, extraKcal, perDay }: Schedule,
  energy: number | undefined,
): { weekdayKcal: number[] | null; trainingDays: number | null } {
  if (source === 'custom') return { weekdayKcal: perDay?.some(Boolean) ? perDay : null, trainingDays: null }
  const trains = DAYS.filter((day) => weekdays.includes(day))
  const resting = DAYS.length - trains.length
  if (!trains.length) return { weekdayKcal: null, trainingDays: null }
  // with seven of one kind there was no day to take from
  if (!resting) return { weekdayKcal: null, trainingDays: DAYS.length }
  const due = (extraKcal * trains.length) / resting
  const rest = -Math.round(Math.min(due, (energy ?? Infinity) * MOST_FROM_REST))
  const training = Math.round(clamp(extraKcal, 0, MOST_KCAL_OFF))
  return { weekdayKcal: DAYS.map((day) => (trains.includes(day) ? training : rest)), trainingDays: trains.length }
}
