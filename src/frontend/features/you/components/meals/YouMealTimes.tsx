import type { ReactElement } from 'react'
import { UiPanel } from '@/frontend/components/ui'
import { YouReminderRow } from '@/frontend/features/you/components/reminders/YouReminderRow'
import { YOU_REMINDERS_OFF } from '@/frontend/features/you/config/youReminders'
import { useYouPhoneReminders } from '@/frontend/features/you/hooks/useYouPhoneReminders'
import { useApp } from '@/frontend/hooks/app/useApp'
import { YouBorderRow } from './YouBorderRow'
import type { YouMealBand } from '@/frontend/features/you/utils/meals/youMealBand'
import type { YouMealDraft } from '@/frontend/features/you/utils/meals/youMealDraft'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouMealTimesProps {
  meal: YouMealDraft
  bands: YouMealBand[]
  onMeal: (meal: YouMealDraft) => void
  onBands: (bands: YouMealBand[]) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouMealTimes({ meal, bands, onMeal, onBands }: YouMealTimesProps): ReactElement {
  const { t } = useApp()
  const { reminder } = meal
  const { state } = useYouPhoneReminders()
  const isOff = state === 'denied' || state === 'browser'
  const index = bands.findIndex(({ id }) => id === meal.id)
  const next = (index + 1) % bands.length
  return (
    <UiPanel space={3}>
      {bands.length > 1 && (
        <>
          <YouBorderRow border={index} label={t('you.meals.from')} bands={bands} onBands={onBands} />
          <YouBorderRow border={next} label={t('you.meals.to')} bands={bands} onBands={onBands} />
        </>
      )}
      <YouReminderRow
        title={t('you.meals.remind')}
        subtitle={reminder.enabled && isOff ? t(YOU_REMINDERS_OFF[state]) : undefined}
        reminder={reminder}
        onChange={(next) => onMeal({ ...meal, reminder: next })}
      />
    </UiPanel>
  )
}
