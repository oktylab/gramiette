import { type ReactElement, useState } from 'react'
import { Icon, Row, Section } from '@/components/ui'
import { MOST_MEALS } from '@/config/settings/meals'
import { SettingsPage } from '@/features/you/SettingsPage'
import { useApp } from '@/page/app/useApp'
import { usePrefs } from '@/page/app/prefs/usePrefs'
import { MealHours } from './MealHours'
import { MealSheet } from './MealSheet'
import { mealSpans } from './mealSpans'

export function MealsPage(): ReactElement {
  const { t, user } = useApp()
  const save = usePrefs()
  const [openId, setOpenId] = useState<string | null>(null)
  const { mealSlots } = user.settings
  const opened = mealSlots.find(({ id }) => id === openId)
  const spans = mealSpans(user.settings)

  async function add(): Promise<void> {
    const id = `meal_${Date.now().toString(36)}`
    if (await save({ settings: { mealSlots: [...mealSlots, { id, name: t('you.meals.new') }] } })) setOpenId(id)
  }

  return (
    <SettingsPage id="meals">
      <Section>
        {mealSlots.map(({ id, name }) => (
          <Row key={id} title={name} value={<MealHours span={spans[id]} />} chevron onClick={() => setOpenId(id)} />
        ))}
        {mealSlots.length < MOST_MEALS && (
          <button type="button" className="lrow tap has-i" onClick={() => void add()}>
            <span className="lrow-i">
              <Icon name="plus" />
            </span>
            <span className="lrow-t">{t('you.meals.add')}</span>
          </button>
        )}
      </Section>
      {opened && <MealSheet key={opened.id} meal={opened} onClose={() => setOpenId(null)} />}
    </SettingsPage>
  )
}
