import type { ReactElement } from 'react'
import { SwitchRow } from '@/components/settings/SwitchRow'
import { TimePill } from '@/components/ui'
import type { UserSettings } from '@/config/settings/app'
import { useApp } from '@/page/app/useApp'
import { minutesOf } from '@/rules/days/clock'
import { inQuietHours } from '@/rules/days/quietHours'

type Reminder = UserSettings['logReminder']

interface ReminderRowProps {
  id: string
  title: string
  reminder: Reminder
  onSwitch: (reminder: Reminder) => void
  onTime: (reminder: Reminder) => void
}

// One that comes at a time of its own, and says so when the quiet hours swallow it.
export function ReminderRow({ id, title, reminder, onSwitch, onTime }: ReminderRowProps): ReactElement {
  const { t, user } = useApp()
  const { enabled, time } = reminder
  const isMuted = enabled && inQuietHours(user.settings.quietHours, minutesOf(time))
  return (
    <SwitchRow
      id={id}
      title={title}
      subtitle={isMuted ? t('you.remind.muted') : undefined}
      checked={enabled}
      onChange={(on) => onSwitch({ ...reminder, enabled: on })}
    >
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
