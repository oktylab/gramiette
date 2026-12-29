import type { ReactElement } from 'react'
import { Row, Section } from '@/components/ui'
import { energyConfig } from '@/config/settings/energy'
import type { ReadyEnergy } from '@/contracts/energy'
import { Why } from '@/features/progress'
import { useApp } from '@/page/app/useApp'
import { ruledTargets, type TargetBody } from '@/rules/energy/targets'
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
  const { burn, advice, current, goal } = state
  const cfg = energyConfig(user.settings.energyModel)
  const energy = current?.energy ?? advice.plan.target
  const ruled = ruledTargets(energy, body, goal?.kind ?? 'maintain', cfg)
  const { trainingDays } = body

  function row(id: StepId): StepRowProps {
    return {
      id,
      value: stepValue(id, state, ruled.targets, fmt),
      formula: id === 'learned' ? null : stepFormula(id, { state, ruled, trainingDays, cfg, t, fmt }),
      info: stepInfo(id, burn, ruled.reasons, app),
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
            {id === 'learned' && <Why energy={state} />}
          </StepRow>
        ))}
        <HowTotal title={t('you.how.burn')} kcal={burn.kcal} />
      </Section>
      <Section>
        {EAT_STEPS.map((id) => (
          <StepRow key={id} {...row(id)} />
        ))}
        <HowTotal title={t('you.how.plan')} kcal={advice.plan.kcal} />
      </Section>
      <Section title={t('you.how.of', { kcal: fmt.energy(energy) })}>
        {FOOD_STEPS.map((id) => (
          <StepRow key={id} {...row(id)} />
        ))}
      </Section>
    </>
  )
}
