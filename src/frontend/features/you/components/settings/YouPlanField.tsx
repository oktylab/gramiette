import { useSuspenseQuery } from '@tanstack/react-query'
import type { ReactElement } from 'react'
import { UiAnswer, UiButton } from '@/frontend/components/ui'
import { useYouTargetsToday } from '@/frontend/features/you/hooks/useYouTargetsToday'
import { useApp } from '@/frontend/hooks/app/useApp'
import { energyQueries } from '@/frontend/queries/energyQueries'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouPlanFieldProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouPlanField(_props: YouPlanFieldProps): ReactElement {
  const { t, fmt } = useApp()
  const goal = useSuspenseQuery(energyQueries.goals()).data.current
  const calories = useYouTargetsToday().base?.energy
  if (!calories)
    return (
      <UiAnswer title={t('you.plan.none')}>
        <UiButton look="primary" href="/welcome?from=settings">
          {t('you.goal.setup')}
        </UiButton>
      </UiAnswer>
    )
  return (
    <UiAnswer look="plan" href="/settings/plan">
      <span className="text-18 font-650">
        {goal ? t(`you.goal.${goal.kind}`) : t('you.plan.mine')}
        {goal?.targetKg && <> · {fmt.weight(goal.targetKg)}</>}
      </span>
      <b className="mt-10 text-[min(3rem,16vw)]/1.05 font-760 tracking-20 tabular-nums">{fmt.energyNum(calories)}</b>
      <span className="text-label-2">{t('common.perDay', { unit: fmt.energyUnit })}</span>
    </UiAnswer>
  )
}
