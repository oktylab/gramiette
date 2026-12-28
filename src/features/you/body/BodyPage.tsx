import { type ReactElement, useState } from 'react'
import { WeighSheet } from '@/components/body/WeighSheet'
import { Item } from '@/components/settings/Item'
import { Row, Section } from '@/components/ui'
import { SettingsPage } from '@/features/you/SettingsPage'
import { useEnergyToday } from '@/features/you/useEnergyToday'
import { useApp } from '@/page/app/useApp'
import { ActivityFacts } from './ActivityFacts'
import { BirthYear } from './BirthYear'
import { CalculateAs } from './CalculateAs'
import { DisplayName } from './DisplayName'
import { Height } from './Height'

// The facts the maths needs. Each saves itself.
export function BodyPage(): ReactElement {
  const { t, fmt } = useApp()
  const { data } = useEnergyToday()
  const [isWeighing, setIsWeighing] = useState(false)
  const body = data?.ready ? data.body : null
  const scaleKg = body?.scaleKg ?? null
  return (
    <SettingsPage id="body">
      <Section>
        <DisplayName />
        <Height />
        <Item id="weight">
          <Row
            title={t('you.weight')}
            value={scaleKg ? fmt.weight(scaleKg) : data && t('you.none')}
            chevron
            onClick={() => setIsWeighing(true)}
          />
        </Item>
        <BirthYear />
        <CalculateAs />
        <Item id="bodyFat">
          <Row
            title={t('you.bodyFat')}
            value={body ? `${body.fat.source === 'measured' ? '' : '~'}${fmt.num(body.fat.pct, 0)} %` : t('you.none')}
            chevron
            href="/body"
          />
        </Item>
      </Section>
      <ActivityFacts />
      {isWeighing && <WeighSheet lastKg={scaleKg} onClose={() => setIsWeighing(false)} />}
    </SettingsPage>
  )
}
