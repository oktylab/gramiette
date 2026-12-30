import type { ReactElement } from 'react'
import { heightText } from '@/components/body/heightText'
import { useEnergy } from '@/components/energy/useEnergy'
import { Row, Section } from '@/components/ui'
import { useApp } from '@/page/app/useApp'

export function MyRows(): ReactElement {
  const { t, fmt, user } = useApp()
  const energy = useEnergy()
  const weight = energy.ready && energy.body.scaleKg ? fmt.weight(energy.body.scaleKg) : null
  const height = user.heightCm ? heightText(user.heightCm, user.unitSystem === 'imperial') : null
  return (
    <Section>
      <Row icon="ruler" title={t('you.body')} value={weight ?? height ?? t('you.none')} chevron href="/settings/body" />
      <Row icon="books" title={t('you.library')} chevron href="/library" />
    </Section>
  )
}
