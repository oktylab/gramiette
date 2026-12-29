import type { ReactElement } from 'react'
import { Section } from '@/components/ui'
import { SettingsPage } from '@/features/you/SettingsPage'
import { useApp } from '@/page/app/useApp'
import { usePrefs } from '@/page/app/prefs/usePrefs'
import { MealReminders } from './MealReminders'
import { NotAllowed } from './NotAllowed'
import { ReminderRow } from './ReminderRow'
import { usePhoneReminders } from './usePhoneReminders'
import { WaterReminder } from './WaterReminder'

export function RemindersPage(): ReactElement {
  const { t, user } = useApp()
  const { state, allow, toggle, test } = usePhoneReminders()
  const save = usePrefs()
  return (
    <SettingsPage id="notifications">
      {state !== 'granted' && state !== 'checking' && <NotAllowed state={state} onAllow={() => void allow()} />}
      <Section>
        <ReminderRow
          id="weigh"
          title={t('you.remind.weigh')}
          reminder={user.settings.weighInReminder}
          onSwitch={(next) => toggle(next.enabled, { weighInReminder: next })}
          onTime={(next) => void save({ settings: { weighInReminder: next } })}
        />
        <WaterReminder toggle={toggle} />
      </Section>
      <div id="meals">
        <MealReminders toggle={toggle} />
      </div>
      {state === 'granted' && (
        <button type="button" className="btn" onClick={test}>
          {t('you.remind.test')}
        </button>
      )}
    </SettingsPage>
  )
}
