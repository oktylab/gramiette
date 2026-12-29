import type { ReactElement } from 'react'
import { Row, Section } from '@/components/ui'
import { energyConfig } from '@/config/settings/energy'
import type { ReadyEnergy } from '@/contracts/energy'
import { BurnFound } from '@/features/progress'
import { useApp } from '@/page/app/useApp'
import { ruledTargets, type TargetBody } from '@/rules/energy/targets'
import { eatNow } from './eatNow'
import { HowTotal } from './HowTotal'
import { stepFormula } from './stepFormula'
import { StepRow, type StepRowProps } from './StepRow'
import { BURN_STEPS, EAT_STEPS, FOOD_STEPS, papersOf, type StepId } from './steps'
import { stepInfo, stepValue } from './stepWords'

interface HowSumProps {
  state: ReadyEnergy
  body: TargetBody
}

// The whole sum, from lying still to grams and water, in the order it is made.
export function HowSum({ state, body }: HowSumProps): ReactElement {
  const app = useApp()
  const { t, fmt, user } = app
  const { burn, advice, current, proposed, goal } = state
  const cfg = energyConfig(user.settings.energyModel)
  const { kcal, held } = eatNow(state)
  // what stands for that number, with what the person typed
  const yours = (current?.energy === kcal && current) || proposed
  const ruled = ruledTargets(kcal, body, goal?.kind ?? 'maintain', cfg)
  const { trainingDays } = body
  const isRounded = fmt.energy(advice.plan.kcal) !== fmt.energy(kcal)

  function row(id: StepId): StepRowProps {
    const value = stepValue(id, state, ruled.targets, fmt)
    const own = stepValue(id, state, yours, fmt)
    return {
      id,
      value,
      yours: own === value ? null : own,
      formula: id === 'learned' ? null : stepFormula(id, { state, ruled, trainingDays, cfg, t, fmt }),
      info: stepInfo(id, state, ruled.reasons, app),
      papers: papersOf(id, burn.resting.formula),
    }
  }

  return (
    <>
      <Section>
        {BURN_STEPS.filter((id) => id !== 'training' || burn.training > 0).map((id) => (
          <StepRow key={id} {...row(id)}>
            {id === 'resting' && (
              <Section>
                <Row title={t('you.restingKcal')} chevron href="/settings/body#restingKcal" />
              </Section>
            )}
            {id === 'learned' && <BurnFound energy={state} />}
          </StepRow>
        ))}
        <HowTotal title={t('you.how.burn')} kcal={burn.kcal} />
      </Section>
      <Section>
        {EAT_STEPS.map((id) => (
          <StepRow key={id} {...row(id)} />
        ))}
        {held && (
          <>
            <HowTotal title={t('you.how.plan')} kcal={advice.plan.kcal} />
            <StepRow {...row('held')} />
          </>
        )}
        <HowTotal title={t(held ? 'you.how.eatNow' : 'you.how.eat')} kcal={kcal} isRounded={!held && isRounded} />
      </Section>
      <Section title={t('you.how.of', { kcal: fmt.energy(kcal) })}>
        {FOOD_STEPS.map((id) => (
          <StepRow key={id} {...row(id)} />
        ))}
      </Section>
    </>
  )
}
