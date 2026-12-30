import { LIMITS } from '@/config/energy/limits'
import type { ReadyEnergy } from '@/contracts/energy'
import type { PlanWarning } from '@/domain/energy'
import type { App } from '@/page/app/useApp'
import type { Fmt } from '@/page/format/makeFormat'
import type { OwnPaceProblem } from '@/rules/energy/plan/ownPace'
import { arrivalDay } from './arrivalDay'

export interface PaceWay
  extends Pick<ReadyEnergy['forecast'], 'date' | 'stop'>, Pick<ReadyEnergy['advice']['plan'], 'limit' | 'warnings'> {
  kcal: number
  kgPerWeek: number
}

type Words = Pick<App, 't' | 'fmt'>

interface Warning {
  text: string
  risk: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function problemText(problem: OwnPaceProblem, today: string, { t, fmt }: Pick<App, 't' | 'fmt'>): string {
  const least = fmt.energy(LIMITS.leastKcal)
  switch (problem.field) {
    case 'kgPerWeek':
      if (problem.side === 'least') return t('goal.least.error', { v: smallWeight(problem.nearest, fmt) })
      return t('goal.week.most.error', { v: smallWeight(problem.nearest, fmt), least })
    case 'reachOn':
      return t('goal.earliest.error', { date: arrivalDay(problem.nearest, today, fmt), least })
    case 'kcalPerDay': {
      const v = fmt.energy(problem.nearest)
      if (problem.side === 'most') return t('goal.most.error', { v })
      return problem.nearest === LIMITS.leastKcal ? t('goal.care.error', { v }) : t('goal.least.error', { v })
    }
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function paceWarnings({ kcal, limit, warnings, kgPerWeek }: PaceWay, words: Words): Warning[] {
  const { t, fmt } = words
  const held = limit && {
    text: limit === 'least' ? t('goal.warn.least', { v: fmt.energy(kcal) }) : t(`goal.held.${limit}`),
    risk: limit === 'least' ? t('goal.warn.least.info') : t('goal.held.info'),
  }
  const passed = warnings.map((warning) => ({
    text: textOf(warning, words),
    risk: t(warning.by === 'pace' && kgPerWeek > 0 ? 'goal.warn.gain.info' : `goal.warn.${warning.by}.info`),
  }))
  return held ? [held, ...passed] : passed
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function textOf({ by, at }: PlanWarning, { t, fmt }: Words): string {
  switch (by) {
    case 'pace':
      return t('goal.warn.pace', { n: fmt.num(at, 1) })
    case 'share':
      return t('goal.warn.share', { n: Math.round(at * 100) })
    case 'floor':
    case 'fatSupply':
      return t(`goal.warn.${by}`, { v: fmt.energy(at) })
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function wayEnd(
  { date, stop }: Pick<ReadyEnergy['forecast'], 'date' | 'stop'>,
  today: string,
  { t, fmt }: Words,
): string {
  if (date) return t('goal.around', { date: arrivalDay(date, today, fmt) })
  return stop ? t('goal.stops', { v: fmt.weight(stop.kg) }) : t('goal.long')
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function smallWeight(kg: number, fmt: Fmt): string {
  return `${fmt.num(fmt.weightValue(kg), 2)} ${fmt.weightUnit}`
}
