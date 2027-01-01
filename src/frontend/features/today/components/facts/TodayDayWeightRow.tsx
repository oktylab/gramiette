import type { ReactElement } from 'react'
import { UiIconButton } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useBodyWeights } from '@/frontend/hooks/body/useBodyWeights'
import type { TodayOpen } from '@/frontend/features/today/schemas/todayOpened'
import { useUiEmojiLeft } from '@/frontend/hooks/ui/useUiEmojiLeft'
import { todayWeightPlace } from '@/frontend/features/today/utils/todayWeightPlace'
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
  const place = todayWeightPlace(date)
  useUiEmojiLeft(place)
  return (
    <TodayFactRow
      picture="scales"
      place={place}
      title={t('today.weight')}
      value={reading && fmt.weight(reading.value)}
      action={<UiIconButton icon="plus" label={t('today.weight.add')} onClick={() => onOpen({ is: 'weigh' })} />}
    />
  )
}
