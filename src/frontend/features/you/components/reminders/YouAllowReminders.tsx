import type { ReactElement } from 'react'
import { UiRow, UiSection, UiButton } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { YOU_REMINDERS_OFF } from '@/frontend/features/you/config/youReminders'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouAllowRemindersProps {
  state: keyof typeof YOU_REMINDERS_OFF
  onAllow: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouAllowReminders({ state, onAllow }: YouAllowRemindersProps): ReactElement {
  const { t } = useApp()
  return (
    <UiSection>
      <UiRow icon="bell" title={t(YOU_REMINDERS_OFF[state])}>
        {state === 'prompt' && (
          <UiButton look="primary" size="small" onClick={onAllow}>
            {t('you.remind.allow')}
          </UiButton>
        )}
      </UiRow>
    </UiSection>
  )
}
