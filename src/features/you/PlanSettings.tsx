import type { ReactElement } from 'react'
import { heightText } from '@/components/body/heightText'
import { Row, Section } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { remindersOn } from './reminders/remindersOn'
import { useEnergyToday } from './useEnergyToday'
import { useTargetsToday } from './useTargetsToday'

// A value that is still on its way stays empty; "Not set" stands only where nothing is.
export function PlanSettings(): ReactElement {
  const { t, fmt, user } = useApp()
  const energy = useEnergyToday().data
  const targets = useTargetsToday().data
  const weight = energy?.ready && energy.body.scaleKg ? fmt.weight(energy.body.scaleKg) : null
  const height = user.heightCm ? heightText(user.heightCm, user.unitSystem === 'imperial') : null
  const calories = targets?.base?.energy
  const reminders = remindersOn(user.settings)
  return (
    <Section title={t('you.plan')}>
      <Row
        icon="flag"
        title={t('you.goal')}
        value={energy && t(energy.goal ? `you.goal.${energy.goal.kind}` : 'you.none')}
        chevron
        href="/settings/goal"
      />
      <Row
        icon="target"
        title={t('you.targets')}
        value={calories ? <span className="num">{fmt.energy(calories)}</span> : targets && t('you.none')}
        chevron
        href="/settings/targets"
      />
      <Row
        icon="ruler"
        title={t('you.body')}
        value={weight ?? height ?? (energy && t('you.none'))}
        chevron
        href="/settings/body"
      />
      <Row
        icon="utensils"
        title={t('you.meals')}
        value={t('you.meals.count', { n: user.settings.mealSlots.length })}
        chevron
        href="/settings/meals"
      />
      <Row icon="pill" title={t('supplements.title')} chevron href="/supplements" />
      <Row
        icon="bell"
        title={t('you.remind')}
        value={reminders ? t('you.remind.count', { n: reminders }) : t('you.off')}
        chevron
        href="/settings/notifications"
      />
    </Section>
  )
}
