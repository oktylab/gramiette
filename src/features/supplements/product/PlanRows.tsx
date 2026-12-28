'use client'
import type { ReactElement } from 'react'
import { Row, Switch } from '@/components/ui'
import type { StackItem } from '@/contracts/stack'
import { whenText } from '@/features/supplements/schedule/whenText'
import { useStackActions } from '@/features/supplements/useStackActions'
import { useAtOnce } from '@/page/api/useAtOnce'
import { useApp } from '@/page/app/useApp'

interface PlanRowsProps {
  item: StackItem
  onSchedule: () => void
}

export function PlanRows({ item, onSchedule }: PlanRowsProps): ReactElement {
  const { t, fmt } = useApp()
  const { change } = useStackActions()
  const [isCounted, tap] = useAtOnce(item.countsTowardTotals)
  return (
    <div className="sect-b">
      <Row title={t('supplements.schedule')} value={whenText(item.schedule, t, fmt)} chevron onClick={onSchedule} />
      <Row title={t('supplements.counts')}>
        <Switch
          checked={isCounted}
          onChange={(countsTowardTotals) =>
            tap(countsTowardTotals, 'counts', () => change(item, { countsTowardTotals }))
          }
          label={t('supplements.counts')}
        />
      </Row>
    </div>
  )
}
