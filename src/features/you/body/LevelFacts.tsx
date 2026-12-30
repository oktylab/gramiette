import type { ReactElement } from 'react'
import { round10 } from '@/domain/numbers'
import { useApp } from '@/page/app/useApp'
import type { ActivityLevel } from '@/rules/energy/burn/activityLevels'
import { factorText } from './factorText'

export function LevelFacts({ factor, kcal }: Omit<ActivityLevel, 'everyday'>): ReactElement {
  const { fmt } = useApp()
  return (
    <span className="num flex flex-wrap gap-x-3">
      <span>{factorText(factor, fmt)}</span>
      <span>{`~${fmt.energy(round10(kcal))}`}</span>
    </span>
  )
}
