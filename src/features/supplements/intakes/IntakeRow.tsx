'use client'
import type { ReactElement } from 'react'
import { Menu, Row } from '@/components/ui'
import type { Intake } from '@/contracts/intakes'
import { doseText } from '@/features/supplements/doseText'
import { useApp } from '@/page/app/useApp'
import { relDay } from '@/page/format/days'

interface IntakeRowProps {
  intake: Intake
  onRepeat: () => void
  onDelete: () => void
}

export function IntakeRow({ intake, onRepeat, onDelete }: IntakeRowProps): ReactElement {
  const { t, fmt } = useApp()
  const { supplementId, date, takenAt, snapshot, servings, countsTowardTotals } = intake
  const facts = [
    fmt.time(takenAt),
    doseText(snapshot, servings, t, fmt),
    ...(countsTowardTotals ? [] : [t('supplements.notCounted')]),
  ]
  return (
    <Row title={relDay(date, t, fmt.date)} subtitle={facts.join(', ')}>
      <Menu
        className="iconbtn bare !-me-2.5"
        label={t('supplements.more')}
        items={[
          supplementId !== null && { label: t('supplements.again'), icon: 'check', onClick: onRepeat },
          { label: t('common.delete'), icon: 'trash', danger: true, onClick: onDelete },
        ]}
      />
    </Row>
  )
}
