import type { ReactElement } from 'react'
import { Section } from '@/components/ui'
import type { UserSettings } from '@/config/settings/app'
import type { AtTime } from '@/config/settings/reminders'
import { useApp } from '@/page/app/useApp'
import { usePrefs } from '@/page/app/usePrefs'
import { ReminderRow } from './ReminderRow'
import type { ToggleReminder } from './usePhoneReminders'

const USUAL: Partial<Record<string, string>> = { breakfast: '08:00', dinner: '19:30', snacks: '16:00' }
// The usual time of lunch, and of a meal the person named.
const MIDDLE_OF_THE_DAY = '12:30'

// One for each meal, at its own time, when nothing was logged in it.
export function MealReminders({ toggle }: { toggle: ToggleReminder }): ReactElement {
  const { t, user } = useApp()
  const save = usePrefs()
  const { mealSlots, mealReminders } = user.settings
  const changed = (id: string, next: AtTime): Partial<UserSettings> => ({
    mealReminders: { ...mealReminders, [id]: next },
  })
  return (
    <Section title={t('you.remind.meals')}>
      {mealSlots.map(({ id, name }) => (
        <ReminderRow
          key={id}
          id={`meal-${id}`}
          title={name}
          reminder={mealReminders[id] ?? { enabled: false, time: USUAL[id] ?? MIDDLE_OF_THE_DAY }}
          onSwitch={(next) => toggle(next.enabled, changed(id, next))}
          onTime={(next) => void save({ settings: changed(id, next) })}
        />
      ))}
    </Section>
  )
}
