import type { ReactElement } from 'react'
import type { Targets } from '@/contracts/targets'
import { DatePill, Row, Section } from '@/components/ui'
import { addDays } from '@/domain/days'
import { useApp } from '@/page/app/useApp'
import { relDay } from '@/page/format/days'

const MOST_DAYS_AHEAD = 365

interface ValidFromProps {
  from: string
  today: string
  history: Targets[]
  onChange: (from: string) => void
}

export function ValidFrom({ from, today, history, onChange }: ValidFromProps): ReactElement {
  const { t, fmt } = useApp()
  const replaced = history.filter(({ effectiveFrom }) => effectiveFrom > from && effectiveFrom <= today).length
  return (
    <Section>
      <Row title={t('you.targets.from')} subtitle={replaced ? t('you.targets.replaces', { n: replaced }) : undefined}>
        <DatePill
          value={from}
          max={addDays(today, MOST_DAYS_AHEAD)}
          label={t('you.targets.from')}
          onChange={onChange}
          format={(date) => relDay(date, t, fmt.date)}
        />
      </Row>
      {history.length > 0 && (
        <Row title={t('you.targets.history')} value={history.length} chevron href="/settings/history" />
      )}
    </Section>
  )
}
