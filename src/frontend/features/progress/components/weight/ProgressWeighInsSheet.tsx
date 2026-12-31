import type { ReactElement } from 'react'
import { UiSheet, UiPanel } from '@/frontend/components/ui'
import type { Reading } from '@/shared/schemas/body/readings'
import { ProgressReadings } from '@/frontend/features/progress/components/body/ProgressReadings'
import { useApp } from '@/frontend/hooks/app/useApp'
import { formatCap } from '@/frontend/utils/format/formatCap'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressWeighInsSheetProps {
  items: Reading[]
  onClose: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressWeighInsSheet({ items, onClose }: ProgressWeighInsSheetProps): ReactElement {
  const { t, fmt } = useApp()

  const thisYear = clockCalendar.localISO().slice(0, 4)
  const dateText = (date: string): string =>
    formatCap(
      fmt.date(
        date,
        date.startsWith(thisYear)
          ? { weekday: 'short', day: 'numeric', month: 'short' }
          : { day: 'numeric', month: 'short', year: 'numeric' },
      ),
    )
  return (
    <UiSheet isOpen onClose={onClose} title={t('progress.weighIns')} size="full">
      <UiPanel>
        <ProgressReadings items={items} dayText={dateText} valueText={fmt.weight} />
      </UiPanel>
    </UiSheet>
  )
}
