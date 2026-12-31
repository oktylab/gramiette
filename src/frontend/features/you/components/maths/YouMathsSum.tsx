import type { ReactElement } from 'react'
import { UiRow, UiSection } from '@/frontend/components/ui'
import { energyConfig } from '@/shared/calculations/energy/energyConfig'
import type { ReadyEnergy } from '@/shared/schemas/energy/energy'
import { YouBurnFound } from '@/frontend/features/you/components/maths/YouBurnFound'
import { useApp } from '@/frontend/hooks/app/useApp'
import { ruledTargets, type TargetBody } from '@/shared/calculations/energy/macroTargets'
import { youEatNow } from '@/frontend/features/you/utils/maths/youEatNow'
import { YouMathsTotal } from './YouMathsTotal'
import { youStepFormula } from '@/frontend/features/you/utils/maths/youStepFormula'
import { YouStepRow } from './YouStepRow'
import { YouStepRows } from './YouStepRows'
import { YOU_STEPS, type YouStep } from '@/frontend/features/you/config/youSteps'
import { papersOf, stepInfo, stepValue, type YouStepShown } from '@/frontend/features/you/utils/maths/youSteps'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouMathsSumProps {
  state: ReadyEnergy
  body: TargetBody
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouMathsSum({ state, body }: YouMathsSumProps): ReactElement {
  const app = useApp()
  const { t, fmt, user } = app
  const { burn, advice, current, proposed, goal } = state
  const cfg = energyConfig(user.settings.energyModel)
  const { kcal, held } = youEatNow(state)
  const yours = (current?.energy === kcal && current) || proposed
  const ruled = ruledTargets(kcal, body, goal?.kind ?? 'maintain', cfg)
  const { trainingDays } = body
  const isRounded = fmt.energy(advice.plan.kcal) !== fmt.energy(kcal)

  function row(id: YouStep): YouStepShown {
    const value = stepValue(id, state, ruled.targets, fmt)
    const own = stepValue(id, state, yours, fmt)
    return {
      id,
      value,
      yours: own === value ? null : own,
      formula: youStepFormula(id, { state, ruled, trainingDays, cfg, t, fmt }),
      info: stepInfo(id, state, ruled.reasons, app),
      papers: papersOf(id, burn.resting.formula),
    }
  }

  return (
    <>
      <UiSection>
        {YOU_STEPS.burn
          .filter((id) => id !== 'training' || burn.training > 0)
          .map((id) => (
            <YouStepRow key={id} step={row(id)}>
              {id === 'resting' && (
                <UiSection>
                  <UiRow title={t('you.restingKcal')} hasChevron href="/settings/body#restingKcal" />
                </UiSection>
              )}
              {id === 'learned' && <YouBurnFound energy={state} />}
            </YouStepRow>
          ))}
        <YouMathsTotal title={t('you.how.burn')} kcal={burn.kcal} />
      </UiSection>
      <UiSection>
        <YouStepRows steps={YOU_STEPS.eat.map(row)} />
        {held && (
          <>
            <YouMathsTotal title={t('you.how.plan')} kcal={advice.plan.kcal} />
            <YouStepRow step={row('held')} />
          </>
        )}
        <YouMathsTotal title={t(held ? 'you.how.eatNow' : 'you.how.eat')} kcal={kcal} isRounded={!held && isRounded} />
      </UiSection>
      <UiSection title={t('you.how.of', { kcal: fmt.energy(kcal) })}>
        <YouStepRows steps={YOU_STEPS.food.map(row)} />
      </UiSection>
    </>
  )
}
