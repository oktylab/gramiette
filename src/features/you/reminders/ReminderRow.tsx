import type { ReactElement } from 'react'
import { SwitchRow } from '@/components/settings/SwitchRow'
import { TimePill } from '@/components/ui'
import type { AtTime } from '@/config/settings/reminders'
import { useApp } from '@/page/app/useApp'

interface ReminderRowProps {
  id: string
  title: string
  reminder: AtTime
  onSwitch: (reminder: AtTime) => void
  onTime: (reminder: AtTime) => void
}

// One that comes at a time of its own.
export function ReminderRow({ id, title, reminder, onSwitch, onTime }: ReminderRowProps): ReactElement {
  const { t } = useApp()
  const { enabled, time } = reminder
  return (
    <SwitchRow id={id} title={title} checked={enabled} onChange={(on) => onSwitch({ ...reminder, enabled: on })}>
      {enabled && (
        <TimePill
          value={time}
          label={t('you.remind.time', { name: title })}
          onChange={(next) => onTime({ ...reminder, time: next })}
        />
      )}
    </SwitchRow>
  )
}
