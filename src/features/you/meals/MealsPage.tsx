import { type ReactElement, useState } from 'react'
import { Icon, Row } from '@/components/ui'
import { MOST_MEALS } from '@/config/settings/meals'
import { SettingsPage } from '@/features/you/SettingsPage'
import { useApp } from '@/page/app/useApp'
import { bandsOf } from './mealBands'
import { MealDay } from '@/features/you/meals/day/MealDay'
import { MealSheet } from './MealSheet'
import { useMeals } from './useMeals'

export function MealsPage(): ReactElement {
  const { t, user } = useApp()
  const { mealSlots } = user.settings
  const [openId, setOpenId] = useState<string | null>(null)
  const { arrange } = useMeals()
  const bands = bandsOf(user.settings)
  const without = mealSlots.filter(({ id }) => !bands.some((band) => band.id === id))
  return (
    <SettingsPage id="meals">
      <MealDay bands={bands} onKeep={arrange} onOpen={setOpenId} />
      <div className="mday-end">
        {without.map(({ id, name }) => (
          <Row key={id} title={name} value={t('you.meals.never')} chevron onClick={() => setOpenId(id)} />
        ))}
        {mealSlots.length < MOST_MEALS && (
          <button type="button" className="btn" onClick={() => setOpenId(`meal_${Date.now().toString(36)}`)}>
            <Icon name="plus" />
            {t('you.meals.add')}
          </button>
        )}
      </div>
      {openId && <MealSheet key={openId} id={openId} onClose={() => setOpenId(null)} />}
    </SettingsPage>
  )
}
