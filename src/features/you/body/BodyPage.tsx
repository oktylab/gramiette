import { type ReactElement, useState } from 'react'
import { WeighSheet } from '@/components/body/WeighSheet'
import { useEnergy } from '@/components/energy/useEnergy'
import { Item, Row, Section } from '@/components/ui'
import { MeasureSheet } from '@/features/progress'
import { useApp } from '@/page/app/useApp'
import { ActivityFacts } from './ActivityFacts'
import { BirthYear } from './BirthYear'
import { CalculateAs } from './CalculateAs'
import { DisplayName } from './DisplayName'
import { Height } from './Height'

export function BodyPage(): ReactElement {
  const { t, fmt } = useApp()
  const state = useEnergy()
  const [open, setOpen] = useState<'weight' | 'bodyFat' | null>(null)
  const close = (): void => setOpen(null)
  const body = state.ready ? state.body : null
  const scaleKg = body?.scaleKg ?? null
  const fat = body && `${body.fat.source === 'measured' ? '' : '~'}${fmt.num(body.fat.pct, 0)} %`
  return (
    <>
      <Section>
        <DisplayName />
        <CalculateAs />
        <BirthYear />
        <Height />
        <Item id="weight">
          <Row
            title={t('you.weight')}
            value={scaleKg ? fmt.weight(scaleKg) : t('you.none')}
            chevron
            onClick={() => setOpen('weight')}
          />
        </Item>
        <Item id="bodyFat">
          <Row title={t('you.bodyFat')} value={fat ?? t('you.none')} chevron onClick={() => setOpen('bodyFat')} />
        </Item>
      </Section>
      <ActivityFacts />
      {open === 'weight' && <WeighSheet lastKg={scaleKg} onClose={close} />}
      {open === 'bodyFat' && <MeasureSheet start="bodyFat" onClose={close} />}
    </>
  )
}
