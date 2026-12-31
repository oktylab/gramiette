import { ADVICE } from '@/backend/config/energy/advice'
import { LOGGING } from '@/shared/config/energy/logging'
import type { EnergyConfig } from '@/shared/calculations/energy/energyConfig'
import { addDays } from '@/shared/utils/days'
import { median } from '@/shared/utils/numbers'
import { type Body, bySex, composition } from '@/shared/calculations/body/composition'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface LowDay {
  date: string
  kcal: number
  usual: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
    const before = Array.from({ length: LOGGING.usualDays }, (_, i) => eaten.get(addDays(date, -1 - i)))
    const known = before.filter((value) => value !== undefined)
    const usual = known.length >= LOGGING.usualNeeds ? median(known) : (targetOn(date) ?? 0)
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
  if (!eaten || eaten.days < LOGGING.lowEnergyNeeds) return false
  const { fat, leanKg } = composition(body)
  if (fat.pct >= bySex(body, (sex) => ADVICE.lowEnergyFat[sex])) return false
  const least = bySex(body, (sex) => (sex === 'male' ? cfg.lowEnergyMale : cfg.lowEnergyFemale))
  return (eaten.kcal - (body.trainingDays * LOGGING.sessionKcal) / 7) / leanKg < least
}
