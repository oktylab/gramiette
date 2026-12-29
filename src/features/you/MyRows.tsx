import type { ReactElement } from 'react'
import { heightText } from '@/components/body/heightText'
import { Row, Section } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { useEnergyToday } from './useEnergyToday'
import { useTargetsToday } from './useTargetsToday'

// What belongs to the person. A value that is still on its way stays empty; "Not set" stands only where nothing is.
export function MyRows(): ReactElement {
  const { t, fmt, user } = useApp()
  const energy = useEnergyToday().data
  const targets = useTargetsToday().data
  const weight = energy?.ready && energy.body.scaleKg ? fmt.weight(energy.body.scaleKg) : null
  const height = user.heightCm ? heightText(user.heightCm, user.unitSystem === 'imperial') : null
  const calories = targets?.base?.energy
  return (
    <Section>
      <Row
        icon="flag"
        title={t('you.plan.mine')}
        value={calories ? <span className="num">{fmt.energy(calories)}</span> : targets && t('you.none')}
        chevron
        href="/settings/plan"
      />
      <Row
        icon="ruler"
        title={t('you.body')}
        value={weight ?? height ?? (energy && t('you.none'))}
        chevron
        href="/settings/body"
      />
      <Row icon="books" title={t('you.library')} chevron href="/library" />
    </Section>
  )
}
