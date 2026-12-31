import type { ReactElement } from 'react'
import { UiSection, UiButton } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { YouAllowReminders } from '@/frontend/features/you/components/reminders/YouAllowReminders'
import { YouReminderRow } from '@/frontend/features/you/components/reminders/YouReminderRow'
import { useYouPhoneReminders } from '@/frontend/features/you/hooks/useYouPhoneReminders'
import { YouWaterReminder } from '@/frontend/features/you/components/reminders/YouWaterReminder'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouRemindersPageProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouRemindersPage(_props: YouRemindersPageProps): ReactElement {
  const { t, user } = useApp()
  const { state, allow, toggle, test } = useYouPhoneReminders()
  const { weighInReminder } = user.settings
  return (
    <>
      {state !== 'granted' && state !== 'checking' && <YouAllowReminders state={state} onAllow={() => void allow()} />}
      <UiSection>
        <YouReminderRow
          id="weigh"
          title={t('you.remind.weigh')}
          reminder={weighInReminder}
          onChange={(next) => toggle(next.enabled && !weighInReminder.enabled, { weighInReminder: next })}
        />
        <YouWaterReminder toggle={toggle} />
      </UiSection>
      {state === 'granted' && <UiButton onClick={test}>{t('you.remind.test')}</UiButton>}
    </>
  )
}
