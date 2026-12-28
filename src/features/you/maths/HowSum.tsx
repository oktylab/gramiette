import type { ReactElement } from 'react'
import { factorText } from '@/components/activity/factorText'
import { BurnBasis } from '@/components/energy/BurnBasis'
import { Row, Section } from '@/components/ui'
import type { ReadyEnergy } from '@/contracts/energy'
import { useApp } from '@/page/app/useApp'
import { trainingsAWeek } from '@/rules/energy/dayTargets'
import { HowStep } from './HowStep'
import { HowTotal } from './HowTotal'

export function HowSum({ state }: { state: ReadyEnergy }): ReactElement {
  const { t, fmt, user } = useApp()
  const { burn, advice, current } = state
  const day = user.activityFactor === null ? t(`activity.${user.everyday ?? 'sitting'}`) : t('activity.own')
  const factor = factorText(burn.pal - burn.training / burn.resting.kcal, fmt)
  const signed = (kcal: number): string => `${Math.round(kcal) < 0 ? '−' : '+'} ${fmt.energy(Math.abs(kcal))}`
  return (
    <>
      <Section>
        <HowStep id="resting" value={fmt.energy(burn.resting.kcal)} wiki="resting-energy" />
        <HowStep
          id="activity"
          basis={`${day}, ${factor}`}
          value={signed(burn.guess - burn.training - burn.resting.kcal)}
          wiki="daily-burn"
        />
        {burn.training > 0 && (
          <HowStep
            id="training"
            basis={t('you.how.training.week', { n: trainingsAWeek(user) })}
            value={signed(burn.training)}
            wiki="daily-burn"
          />
        )}
        <HowStep
          id="learned"
          value={signed(burn.kcal - burn.guess)}
          basis={<BurnBasis energy={state} />}
          wiki="how-burn-is-estimated"
        />
        <HowTotal title={t('you.how.burn')} kcal={burn.kcal} />
      </Section>
      <Section>
        <HowStep id="follow" value={signed(burn.maintenance - burn.kcal)} wiki="adaptation-and-plateaus" />
        <HowStep id="pace" value={signed(advice.plan.kcal - burn.maintenance)} wiki="pace-of-loss" />
        <HowTotal title={t('you.how.plan')} kcal={advice.plan.kcal} />
        {current?.energy !== undefined && (
          <Row
            title={t('you.how.target')}
            value={<span className="num">{fmt.energy(current.energy)}</span>}
            chevron
            href="/settings/targets"
          />
        )}
      </Section>
    </>
  )
}
