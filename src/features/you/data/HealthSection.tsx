import type { ReactElement } from 'react'
import { Item } from '@/components/settings/Item'
import { Row, Section } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { useHasPlugin } from '@/page/native/native'
import { HealthSwitches } from './HealthSwitches'

export function HealthSection(): ReactElement {
  const { t } = useApp()
  if (useHasPlugin('Health')) return <HealthSwitches />
  return (
    <Section>
      <Item id="health">
        <Row title={t('you.health')} value={t('you.health.browser')} />
      </Item>
    </Section>
  )
}
