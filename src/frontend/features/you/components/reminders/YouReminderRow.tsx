import type { ReactElement } from 'react'
import { UiSwitchRow, UiTimePill } from '@/frontend/components/ui'
import type { AtTime } from '@/shared/config/settings/reminders'
import { useApp } from '@/frontend/hooks/app/useApp'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouReminderRowProps {
  id?: string
  title: string
  subtitle?: string | undefined
  reminder: AtTime
  onChange: (reminder: AtTime) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouReminderRow({ id, title, subtitle, reminder, onChange }: YouReminderRowProps): ReactElement {
  const { t } = useApp()
  const { enabled, time } = reminder
  return (
    <UiSwitchRow
      id={id}
      title={title}
      subtitle={subtitle}
      isOn={enabled}
      onChange={(isOn) => onChange({ ...reminder, enabled: isOn })}
    >
      {enabled && (
        <UiTimePill
          value={time}
          label={t('you.remind.time', { name: title })}
          onChange={(next) => onChange({ ...reminder, time: next })}
        />
      )}
    </UiSwitchRow>
  )
}
