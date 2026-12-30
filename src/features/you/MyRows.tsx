import type { ReactElement } from 'react'
import { heightText } from '@/components/body/heightText'
import { Row, Section } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { useEnergyToday } from './useEnergyToday'

// What belongs to the person.
export function MyRows(): ReactElement {
  const { t, fmt, user } = useApp()
  const energy = useEnergyToday()
  const weight = energy.ready && energy.body.scaleKg ? fmt.weight(energy.body.scaleKg) : null
  const height = user.heightCm ? heightText(user.heightCm, user.unitSystem === 'imperial') : null
  return (
    <Section>
      <Row icon="ruler" title={t('you.body')} value={weight ?? height ?? t('you.none')} chevron href="/settings/body" />
      <Row icon="books" title={t('you.library')} chevron href="/library" />
    </Section>
  )
}
