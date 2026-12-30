'use client'
import type { ReactElement } from 'react'
import { useWeights } from '@/components/body/useWeights'
import { IconButton } from '@/components/ui'
import type { Open } from '@/features/today/day/opened'
import { useApp } from '@/page/app/useApp'
import { FactPic } from './FactPic'

export function DayWeight({ date, onOpen }: { date: string; onOpen: Open }): ReactElement {
  const { t, fmt } = useApp()
  const weights = useWeights().items
  const reading = weights.find((one) => one.date === date)
  return (
    <div className="fact-h">
      <FactPic name="scale" />
      <div className="meal-m">
        <span className="meal-n">{t('today.weight')}</span>
        {reading && <span className="meal-v num">{fmt.weight(reading.value)}</span>}
      </div>
      <IconButton icon="plus" label={t('today.weight.add')} onClick={() => onOpen({ is: 'weigh' })} />
    </div>
  )
}
