import { durationText, useWay } from '@/components/activity'
import type { ActivityLine } from '@/contracts/activities'
import { sum } from '@/domain/numbers'
import type { Fact } from '@/features/activity/card/Facts'
import { useApp } from '@/page/app/useApp'
import { localISO } from '@/page/format/days'

interface Week {
  /** how many there were */
  about: string
  facts: Fact[]
}

// What the ways of this week come to together.
export function useWeek(list: ActivityLine[]): Week {
  const { t, fmt } = useApp()
  const way = useWay()
  const from = fmt.weekOf(localISO())
  const items = list.filter(({ date }) => date >= from)
  const all = (of: (item: ActivityLine) => number | null): number => sum(items.map((item) => of(item) ?? 0))
  const burned = fmt.energyNum(all(({ kcal }) => kcal))
  return {
    about: `${fmt.num(items.length, 0)} ${t(items.length === 1 ? 'act.count.one' : 'act.count')}`,
    facts: [
      { name: t('act.fact.far'), ...way.far(all(({ distanceM }) => distanceM)) },
      {
        name: t('act.fact.time'),
        value: durationText(
          all(({ seconds }) => seconds),
          t,
        ),
      },
      { name: t('act.fact.burned'), value: burned, unit: fmt.energyUnit },
    ],
  }
}
