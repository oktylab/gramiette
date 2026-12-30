import type { ReactElement } from 'react'
import { useApp } from '@/page/app/useApp'
import type { ActivityLevel } from '@/rules/energy/activityLevels'
import { round10 } from '@/rules/energy/propose'
import { factorText } from '@/components/activity/factorText'

// "× 1.5  ~2,970 kcal"
export function LevelFacts({ factor, kcal }: Omit<ActivityLevel, 'everyday'>): ReactElement {
  const { fmt } = useApp()
  return (
    <span className="num flex flex-wrap gap-x-3">
      <span>{factorText(factor, fmt)}</span>
      <span>{`~${fmt.energy(round10(kcal))}`}</span>
    </span>
  )
}
