import { type ReactElement, useState } from 'react'
import { Icon, Row, Section } from '@/components/ui'
import { MOST_MEALS } from '@/config/settings/meals'
import { SettingsPage } from '@/features/you/SettingsPage'
import { useApp } from '@/page/app/useApp'
import { type MealDraft, draftOf } from './mealDraft'
import { MealHours } from './MealHours'
import { MealSheet } from './MealSheet'
import { mealSpans } from './mealSpans'

// Each meal with its hours, and with its reminder where it has one.
export function MealsPage(): ReactElement {
  const { t, fmt, user } = useApp()
  const { settings } = user
  const { mealSlots } = settings
  const [opened, setOpened] = useState<MealDraft | null>(null)
  const spans = mealSpans(settings)
  const open = (id: string): void => setOpened(draftOf(settings, id))
  function reminderOf(id: string): string | undefined {
    const { reminder } = draftOf(settings, id)
    return reminder.enabled ? t('you.meals.remind.at', { time: fmt.time(`2026-01-01T${reminder.time}:00`) }) : undefined
  }
  return (
    <SettingsPage id="meals">
      <Section>
        {mealSlots.map(({ id, name }) => (
          <Row
            key={id}
            title={name}
            subtitle={reminderOf(id)}
            value={<MealHours span={spans[id]} />}
            chevron
            onClick={() => open(id)}
          />
        ))}
        {mealSlots.length < MOST_MEALS && (
          <button type="button" className="lrow tap has-i" onClick={() => open(`meal_${Date.now().toString(36)}`)}>
            <span className="lrow-i">
              <Icon name="plus" />
            </span>
            <span className="lrow-t">{t('you.meals.add')}</span>
          </button>
        )}
      </Section>
      {opened && <MealSheet key={opened.id} meal={opened} onClose={() => setOpened(null)} />}
    </SettingsPage>
  )
}
