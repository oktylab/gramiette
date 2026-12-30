import type { EnergyConfig } from '@/config/settings/energy'

interface Shown {
  needs: { loggedDays: number; weighIns: number }
  points: { intake: number | null; scaleKg: number | null }[]
}

interface BurnBasis {
  isLearnt: boolean
  loggedDays: number
  weighIns: number
}

interface DayBurn {
  kcal: number
  resting: { kcal: number }
  recorded: { kcal: number } | null
}

interface BurnParts {
  resting: number
  activities: number
  day: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function burnBasis(
  energy: Shown | null,
  { needDays, needWeighIns }: Pick<EnergyConfig, 'needDays' | 'needWeighIns'>,
): BurnBasis {
  if (!energy) return { isLearnt: false, loggedDays: 0, weighIns: 0 }
  const { needs, points } = energy
  const has = (key: 'intake' | 'scaleKg', least: number): boolean =>
    points.filter((point) => point[key] !== null).length >= least
  const isRecent = needs.loggedDays === 0 && needs.weighIns === 0
  return {
    isLearnt: isRecent || (has('intake', needDays) && has('scaleKg', needWeighIns)),
    loggedDays: needDays - needs.loggedDays,
    weighIns: needWeighIns - needs.weighIns,
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function burnParts({ kcal, resting, recorded }: DayBurn): BurnParts | null {
  if (!recorded?.kcal) return null
  const day = kcal - resting.kcal - recorded.kcal
  return day > 0 ? { resting: resting.kcal, activities: recorded.kcal, day } : null
}
