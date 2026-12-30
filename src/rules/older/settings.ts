import { z } from 'zod'
import type { UserSettings } from '@/config/settings/app'
import { clock } from '@/config/settings/checks'
import type { EnergyConfig } from '@/config/settings/energy'
import { MOST_KCAL_OFF } from '@/config/settings/needs'
import type { AtTime } from '@/config/settings/reminders'
import { minutesOf } from '@/domain/clock'
import { clamp } from '@/domain/numbers'
import { bySex } from '@/rules/body/composition'
import { activityLevel, restingEnergy } from '@/rules/energy/burn/firstGuess'
import type { Person } from '@/rules/energy/burn/person'

const OlderReminders = z.object({ quietHours: z.object({ enabled: z.literal(true), from: clock, to: clock }) })

const ADULT = 19

const DRI_2023: Record<Category, Record<'male' | 'female', Weights>> = {
  inactive: {
    male: { base: 753.07, age: -10.83, height: 6.5, weight: 14.1 },
    female: { base: 584.9, age: -7.01, height: 5.72, weight: 11.71 },
  },
  lowActive: {
    male: { base: 581.47, age: -10.83, height: 8.3, weight: 14.94 },
    female: { base: 575.77, age: -7.01, height: 6.6, weight: 12.14 },
  },
  active: {
    male: { base: 1004.82, age: -10.83, height: 6.52, weight: 15.91 },
    female: { base: 710.25, age: -7.01, height: 6.54, weight: 12.34 },
  },
  veryActive: {
    male: { base: -517.88, age: -10.83, height: 15.61, weight: 19.11 },
    female: { base: 511.83, age: -7.01, height: 9.07, weight: 12.56 },
  },
}

const DAYS = [0, 1, 2, 3, 4, 5, 6]

const MOST_FROM_REST = 0.25

const Schedule = z.object({
  enabled: z.literal(true),
  source: z.enum(['weekdays', 'custom']).catch('weekdays'),
  weekdays: z.array(z.number()).catch([1, 3, 5]),
  extraKcal: z.number().catch(200),
  perDay: z.array(z.number()).length(DAYS.length).optional().catch(undefined),
})

const Older = z.object({
  energyModel: z
    .object({ startFrom: z.literal('dri2023') })
    .optional()
    .catch(undefined),
  dayTargets: Schedule.optional().catch(undefined),
  today: z
    .object({ hidden: z.array(z.unknown()) })
    .optional()
    .catch(undefined),
})

type Hours = z.infer<typeof OlderReminders>['quietHours']

type Reminders = Pick<UserSettings, 'waterReminders' | 'weighInReminder' | 'mealReminders'>

type Category = 'inactive' | 'lowActive' | 'active' | 'veryActive'

interface Weights {
  base: number
  age: number
  height: number
  weight: number
}

type Schedule = z.infer<typeof Schedule>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function keptSilent(stored: unknown, now: Reminders): Reminders | null {
  const older = OlderReminders.safeParse(stored)
  if (!older.success) return null
  const { quietHours: quiet } = older.data
  const heard = (one: AtTime): AtTime => ({ ...one, enabled: one.enabled && !isQuiet(quiet, one.time) })
  return {
    waterReminders: { ...now.waterReminders, ...outside(quiet, now.waterReminders) },
    weighInReminder: heard(now.weighInReminder),
    mealReminders: Object.fromEntries(Object.entries(now.mealReminders).map(([id, one]) => [id, heard(one)])),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function outside(
  quiet: Hours,
  { enabled, ...hours }: UserSettings['waterReminders'],
): Pick<UserSettings['waterReminders'], 'enabled' | 'from' | 'to'> {
  const from = isQuiet(quiet, hours.from) ? quiet.to : hours.from
  const to = isQuiet(quiet, hours.to) ? quiet.from : hours.to
  if (minutesOf(from) >= minutesOf(to)) return { enabled: false, from: hours.from, to: hours.to }
  return { enabled, from, to }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isQuiet({ from, to }: Hours, time: string): boolean {
  const [start, end, at] = [minutesOf(from), minutesOf(to), minutesOf(time)]
  return start <= end ? at >= start && at < end : at >= start || at < end
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function driFactor(person: Person, cfg: EnergyConfig): number | null {
  if (person.age < ADULT) return null
  return dri2023(person, activityLevel(person, cfg)) / restingEnergy(person, cfg.resting).kcal
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function dri2023(person: Person, pal: number): number {
  const equations = DRI_2023[categoryOf(pal)]
  return bySex(person, (sex) => {
    const { base, age, height, weight } = equations[sex]
    return base + age * person.age + height * person.heightCm + weight * person.weightKg
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function categoryOf(pal: number): Category {
  if (pal < 1.53) return 'inactive'
  if (pal < 1.68) return 'lowActive'
  return pal < 1.85 ? 'active' : 'veryActive'
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
export function weekOf(
  { source, weekdays, extraKcal, perDay }: Schedule,
  energy: number | undefined,
): { weekdayKcal: number[] | null; trainingDays: number | null } {
  if (source === 'custom') return { weekdayKcal: perDay?.some(Boolean) ? perDay : null, trainingDays: null }
  const trains = DAYS.filter((day) => weekdays.includes(day))
  const resting = DAYS.length - trains.length
  if (!trains.length) return { weekdayKcal: null, trainingDays: null }
  if (!resting) return { weekdayKcal: null, trainingDays: DAYS.length }
  const due = (extraKcal * trains.length) / resting
  const rest = -Math.round(Math.min(due, (energy ?? Infinity) * MOST_FROM_REST))
  const training = Math.round(clamp(extraKcal, 0, MOST_KCAL_OFF))
  return { weekdayKcal: DAYS.map((day) => (trains.includes(day) ? training : rest)), trainingDays: trains.length }
}
