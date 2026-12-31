import type { ReactElement } from 'react'
import { UiIconButton } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useBodyWeights } from '@/frontend/hooks/body/useBodyWeights'
import type { TodayOpen } from '@/frontend/features/today/schemas/todayOpened'
import { TodayFactRow } from './TodayFactRow'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface TodayDayWeightRowProps {
  date: string
  onOpen: TodayOpen
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function TodayDayWeightRow({ date, onOpen }: TodayDayWeightRowProps): ReactElement {
  const { t, fmt } = useApp()
  const reading = useBodyWeights().items.find((one) => one.date === date)
  return (
    <TodayFactRow
      picture="scales"
      title={t('today.weight')}
      value={reading && fmt.weight(reading.value)}
      action={<UiIconButton icon="plus" label={t('today.weight.add')} onClick={() => onOpen({ is: 'weigh' })} />}
    />
  )
}
