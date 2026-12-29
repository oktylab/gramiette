import type { ReactElement } from 'react'
import { useWay } from '@/components/activity'
import type { ActivityLine } from '@/contracts/activities'
import { useExerciseName } from '@/features/activity/gym/exerciseName'
import { useSetsText } from '@/features/activity/gym/useSetsText'
import { useApp } from '@/page/app/useApp'
import { clockText } from '@/page/format/clockText'

interface Fact {
  name: string
  value: string
}

// What was noted, set by set, and how high it went.
export function DoneRows({ item }: { item: ActivityLine }): ReactElement | null {
  const { t, fmt } = useApp()
  const way = useWay()
  const nameOf = useExerciseName()
  const { setsText } = useSetsText()
  const facts = ((): Fact[] => {
    const { detail, climbM } = item
    switch (detail.way) {
      case 'gym':
        return detail.exercises
          .filter(({ sets }) => sets.length)
          .map((exercise) => ({ name: nameOf(exercise), value: setsText(exercise.sets) }))
      case 'reps':
        return detail.sets.length ? [{ name: t('act.trend.sets'), value: detail.sets.join(', ') }] : []
      case 'rounds':
        return detail.rounds.length
          ? [{ name: t('act.unit.rounds'), value: detail.rounds.map(clockText).join(', ') }]
          : []
      case 'pool':
        return [
          { name: t('act.pool.of', { n: fmt.num(detail.poolM) }), value: t('act.lengths', { n: detail.lengths }) },
        ]
      case 'mill':
      case 'route':
        return climbM ? [{ name: t('act.climb'), value: way.height(climbM) }] : []
    }
  })()
  if (!facts.length) return null
  return (
    <>
      {item.detail.way === 'gym' && <h2 className="act-h">{t('act.gym.done')}</h2>}
      <dl className="act-facts num">
        {facts.map(({ name, value }) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </>
  )
}
