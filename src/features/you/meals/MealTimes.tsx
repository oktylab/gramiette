import type { ReactElement } from 'react'
import { SwitchRow } from '@/components/settings/SwitchRow'
import { TimePill } from '@/components/ui'
import { useNotAllowed } from '@/features/you/reminders/useNotAllowed'
import { useApp } from '@/page/app/useApp'
import { BorderRow } from './BorderRow'
import type { MealBand } from './mealBands'
import type { MealDraft } from './mealDraft'

interface MealTimesProps {
  meal: MealDraft
  bands: MealBand[]
  onMeal: (meal: MealDraft) => void
  onBands: (bands: MealBand[]) => void
}

// When it begins and ends, and when to be asked about it if nothing was logged.
export function MealTimes({ meal, bands, onMeal, onBands }: MealTimesProps): ReactElement {
  const { t } = useApp()
  const { reminder } = meal
  const why = useNotAllowed()
  const index = bands.findIndex(({ id }) => id === meal.id)
  const next = (index + 1) % bands.length
  return (
    <div className="sect-b mt-3">
      {bands.length > 1 && (
        <>
          <BorderRow border={index} label={t('you.meals.from')} bands={bands} onBands={onBands} />
          <BorderRow border={next} label={t('you.meals.to')} bands={bands} onBands={onBands} />
        </>
      )}
      <SwitchRow
        title={t('you.meals.remind')}
        subtitle={reminder.enabled && why ? why : undefined}
        checked={reminder.enabled}
        onChange={(enabled) => onMeal({ ...meal, reminder: { ...reminder, enabled } })}
      >
        {reminder.enabled && (
          <TimePill
            value={reminder.time}
            label={t('you.remind.time', { name: t('you.meals.remind') })}
            onChange={(time) => onMeal({ ...meal, reminder: { ...reminder, time } })}
          />
        )}
      </SwitchRow>
    </div>
  )
}
