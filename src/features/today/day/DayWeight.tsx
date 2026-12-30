'use client'
import type { ReactElement } from 'react'
import { useWeights } from '@/components/body/useWeights'
import { IconButton } from '@/components/ui'
import { FactPic } from './FactPic'
import type { Open } from '@/features/today/opened'
import { useApp } from '@/page/app/useApp'

// What the scale said that day, or only the way to say it.
export function DayWeight({ date, onOpen }: { date: string; onOpen: Open }): ReactElement {
  const { t, fmt } = useApp()
  const weights = useWeights().data?.items
  const reading = weights?.find((one) => one.date === date)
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
