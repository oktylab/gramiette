import type { ReactElement } from 'react'
import { useApp } from '@/page/app/useApp'
import { usePrefs } from '@/page/app/usePrefs'
import { ReminderRow } from './ReminderRow'
import type { ToggleReminder } from './usePhoneReminders'

interface TimedReminderProps {
  id: 'weigh' | 'log' | 'protein'
  setting: 'weighInReminder' | 'logReminder' | 'proteinNudge'
  toggle: ToggleReminder
}

export function TimedReminder({ id, setting, toggle }: TimedReminderProps): ReactElement {
  const { t, user } = useApp()
  const save = usePrefs()
  return (
    <ReminderRow
      id={id}
      title={t(`you.remind.${id}`)}
      reminder={user.settings[setting]}
      onSwitch={(next) => toggle(next.enabled, { [setting]: next })}
      onTime={(next) => void save({ settings: { [setting]: next } })}
    />
  )
}
