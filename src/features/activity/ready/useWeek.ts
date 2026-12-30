import { useWay } from '@/components/activity'
import type { ActivityLine } from '@/contracts/activities'
import { sum } from '@/domain/numbers'
import type { Fact } from '@/features/activity/card/Figures'
import { useApp } from '@/page/app/useApp'
import { localISO } from '@/page/format/days'

interface Week {
  metres: number
  seconds: number
  facts: Fact[]
}

// What the ways of this week come to together.
export function useWeek(list: ActivityLine[]): Week {
  const { t, fmt } = useApp()
  const way = useWay()
  const from = fmt.weekOf(localISO())
  const items = list.filter(({ date }) => date >= from)
  const all = (of: (item: ActivityLine) => number | null): number => sum(items.map((item) => of(item) ?? 0))
  return {
    metres: all(({ distanceM }) => distanceM),
    seconds: all(({ seconds }) => seconds),
    facts: [
      { name: fmt.energyUnit, value: fmt.energyNum(all(({ kcal }) => kcal)) },
      { name: t(items.length === 1 ? 'act.count.one' : 'act.count'), value: fmt.num(items.length, 0) },
      { name: t('act.climbed'), value: way.height(all(({ climbM }) => climbM)) },
    ],
  }
}
