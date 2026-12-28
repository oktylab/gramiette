'use client'
import type { ReactElement } from 'react'
import { Section } from '@/components/ui'
import { intakes } from '@/contracts/intakes'
import type { StackItem } from '@/contracts/stack'
import { addDays, eachDate } from '@/domain/days'
import { useAnswer } from '@/page/api/useAnswer'
import { useApp } from '@/page/app/useApp'
import { DayDots } from './DayDots'
import { IntakeRow } from './IntakeRow'
import { newestFirst } from './newestFirst'
import { useIntakeActions } from './useIntakeActions'

const DAYS = 14
const MOST_ROWS = 40

interface IntakeHistoryProps {
  supplementId: string
  /** the last of the two weeks */
  to: string
  stack: StackItem[]
}

// One product over two weeks: a dot for every day, and what was taken when.
export function IntakeHistory({ supplementId, to, stack }: IntakeHistoryProps): ReactElement | null {
  const { t } = useApp()
  const { repeat, remove } = useIntakeActions()
  const from = addDays(to, 1 - DAYS)
  const { data } = useAnswer(intakes.list, { query: { from, to } })
  const items = data?.items.filter((intake) => intake.supplementId === supplementId) ?? []
  if (!items.length) return null
  const taken = new Set(items.map((intake) => intake.date))
  const summary = t('supplements.daysOf', { n: taken.size, of: DAYS })
  return (
    <Section title={t('supplements.history')} action={<span className="small muted">{summary}</span>}>
      <DayDots days={eachDate(from, to)} taken={taken} label={summary} />
      {newestFirst(items)
        .slice(0, MOST_ROWS)
        .map((intake) => (
          <IntakeRow
            key={intake.id}
            intake={intake}
            onRepeat={() => void repeat(intake, to, stack)}
            onDelete={() => void remove(intake)}
          />
        ))}
    </Section>
  )
}
