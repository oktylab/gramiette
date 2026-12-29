import type { ReactElement } from 'react'
import { Row, Section, Skeleton } from '@/components/ui'
import { Why } from '@/features/progress'
import { SettingsPage } from '@/features/you/SettingsPage'
import { useEnergyToday } from '@/features/you/useEnergyToday'
import { useApp } from '@/page/app/useApp'
import { HowSum } from './HowSum'

// The sum behind the target, in the order it is made.
export function HowPage(): ReactElement {
  const { t } = useApp()
  const { data } = useEnergyToday()
  return (
    <SettingsPage id="how">
      {!data && <Skeleton height={330} gap={28} />}
      {data?.ready && <HowSum state={data} />}
      {data?.ready && (
        <Section title={t('you.how.learned')}>
          <Why energy={data} />
        </Section>
      )}
      <Section>
        <Row title={t('you.maths')} chevron href="/settings/maths" />
      </Section>
    </SettingsPage>
  )
}
