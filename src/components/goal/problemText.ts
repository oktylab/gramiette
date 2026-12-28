import { LIMITS } from '@/config/energy/limits'
import type { App } from '@/page/app/useApp'
import type { OwnPaceProblem } from '@/rules/energy/ownPaceProblem'
import { arrivalDay } from './arrivalDay'
import { smallWeight } from './wayText'

// The nearest number that works, and what stops the one that was set.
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
