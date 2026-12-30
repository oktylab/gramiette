import type { EnergyConfig } from '@/config/settings/energy'
import { addDays } from '@/domain/days'
import { median } from '@/domain/numbers'
import { type Body, bySex, composition } from '@/rules/body/composition'

const DAYS_BACK = 14

const NEEDS_DAYS = 5

const LOGGED_AT_LEAST = 10

const SESSION_KCAL = 240

export interface LowDay {
  date: string
  kcal: number
  usual: number
}

export interface Eaten {
  kcal: number
  days: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function lowDays(
  eaten: Map<string, number>,
  unsaid: Set<string>,
  share: number,
  targetOn: (date: string) => number | undefined,
): LowDay[] {
  return [...unsaid].sort().flatMap((date) => {
    const kcal = eaten.get(date)
    if (kcal === undefined) return []
    const before = Array.from({ length: DAYS_BACK }, (_, i) => eaten.get(addDays(date, -1 - i)))
    const known = before.filter((value) => value !== undefined)
    const usual = known.length >= NEEDS_DAYS ? median(known) : (targetOn(date) ?? 0)
    return kcal < share * usual ? [{ date, kcal: Math.round(kcal), usual: Math.round(usual) }] : []
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function eatsTooLittle(
  body: Body & { trainingDays: number },
  eaten: Eaten | null,
  cfg: Pick<EnergyConfig, 'lowEnergyMale' | 'lowEnergyFemale'>,
): boolean {
  if (!eaten || eaten.days < LOGGED_AT_LEAST) return false
  const { fat, leanKg } = composition(body)
  if (fat.pct >= bySex(body, (sex) => (sex === 'male' ? 15 : 25))) return false
  const least = bySex(body, (sex) => (sex === 'male' ? cfg.lowEnergyMale : cfg.lowEnergyFemale))
  return (eaten.kcal - (body.trainingDays * SESSION_KCAL) / 7) / leanKg < least
}
