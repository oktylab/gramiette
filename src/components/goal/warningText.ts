import type { PlanWarning } from '@/domain/energy'
import type { App } from '@/page/app/useApp'
import type { PaceWay } from './paceWay'

type Words = Pick<App, 't' | 'fmt'>

// Something a pace goes past, and what that means for the body.
export interface Warning {
  text: string
  risk: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The most telling first. What holds the pace back comes before what it only goes past.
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
