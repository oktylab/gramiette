import Link from 'next/link'
import type { ReactElement } from 'react'
import { Icon, Skeleton } from '@/components/ui'
import { goals } from '@/contracts/goals'
import { useAnswer } from '@/page/api/useAnswer'
import { useApp } from '@/page/app/useApp'
import { useTargetsToday } from './useTargetsToday'

// What the whole app works towards: the goal, and what it asks of a day.
export function PlanField(): ReactElement {
  const { t, fmt } = useApp()
  const goal = useAnswer(goals.list, {}).data?.current
  const targets = useTargetsToday().data
  if (!targets) return <Skeleton height={148} />
  const calories = targets.base?.energy
  if (!calories)
    return (
      <section className="field-in ans">
        <h2>{t('you.plan.none')}</h2>
        <Link href="/welcome?from=settings" className="btn primary">
          {t('you.goal.setup')}
        </Link>
      </section>
    )
  return (
    <Link href="/settings/plan" className="field-in you-plan">
      <span>
        {goal ? t(`you.goal.${goal.kind}`) : t('you.plan.mine')}
        {goal?.targetKg && <> · {fmt.weight(goal.targetKg)}</>}
      </span>
      <b className="num">{fmt.energyNum(calories)}</b>
      <span>{t('you.plan.perDay', { unit: fmt.energyUnit })}</span>
      <Icon name="chevronRight" />
    </Link>
  )
}
