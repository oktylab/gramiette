import type { ReactElement } from 'react'
import { heightText } from '@/components/body/heightText'
import { Row, Section } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { useEnergyToday } from './useEnergyToday'

// What belongs to the person. A value that is still on its way stays empty; "Not set" stands only where nothing is.
export function MyRows(): ReactElement {
  const { t, fmt, user } = useApp()
  const energy = useEnergyToday().data
  const weight = energy?.ready && energy.body.scaleKg ? fmt.weight(energy.body.scaleKg) : null
  const height = user.heightCm ? heightText(user.heightCm, user.unitSystem === 'imperial') : null
  return (
    <Section>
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
