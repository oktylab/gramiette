import type { ReactElement } from 'react'
import { SwitchRow } from '@/components/settings/SwitchRow'
import { Section } from '@/components/ui'
import { SettingsPage } from '@/features/you/SettingsPage'
import { useApp } from '@/page/app/useApp'
import { MealReminders } from './MealReminders'
import { NotAllowed } from './NotAllowed'
import { QuietHours } from './QuietHours'
import { TimedReminder } from './TimedReminder'
import { usePhoneReminders } from './usePhoneReminders'
import { WaterReminder } from './WaterReminder'

export function RemindersPage(): ReactElement {
  const { t, user } = useApp()
  const { state, allow, toggle, test } = usePhoneReminders()
  const { supplementReminders, weeklySummary } = user.settings
  return (
    <SettingsPage id="notifications">
      {state !== 'granted' && state !== 'checking' && <NotAllowed state={state} onAllow={() => void allow()} />}
      <Section>
        <SwitchRow
          id="supplements"
          title={t('you.remind.supplements')}
          checked={supplementReminders}
          onChange={(on) => toggle(on, { supplementReminders: on })}
        />
        <TimedReminder id="weigh" setting="weighInReminder" toggle={toggle} />
        <TimedReminder id="log" setting="logReminder" toggle={toggle} />
        <TimedReminder id="protein" setting="proteinNudge" toggle={toggle} />
        <SwitchRow
          id="week"
          title={t('you.remind.week')}
          checked={weeklySummary}
          onChange={(on) => toggle(on, { weeklySummary: on })}
        />
        <WaterReminder toggle={toggle} />
      </Section>
      <div id="meals">
        <MealReminders toggle={toggle} />
      </div>
      <QuietHours />
      {state === 'granted' && (
        <button type="button" className="btn" onClick={test}>
          {t('you.remind.test')}
        </button>
      )}
    </SettingsPage>
  )
}
