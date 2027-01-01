import { type ReactElement, useState } from 'react'
import { BodyPastDayPill } from '@/frontend/components/body/BodyPastDayPill'
import { UiSheet } from '@/frontend/components/ui'
import type { MeasureKind } from '@/shared/enums/body'
import { useApp } from '@/frontend/hooks/app/useApp'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'
import { BodyMeasureForm } from './BodyMeasureForm'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface BodyMeasureSheetProps {
  start?: MeasureKind
  onClose: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function BodyMeasureSheet({ start, onClose }: BodyMeasureSheetProps): ReactElement {
  const { t } = useApp()
  const [date, setDate] = useState(clockCalendar.localISO())
  return (
    <UiSheet
      isOpen
      onClose={onClose}
      title={t('progress.measure')}
      action={<BodyPastDayPill day={date} label={t('common.date')} onChange={setDate} />}
    >
      <BodyMeasureForm start={start} date={date} onSaved={onClose} />
    </UiSheet>
  )
}
