import { type ReactElement, useState } from 'react'
import { UiRow, UiButton } from '@/frontend/components/ui'
import { MOST_MEALS } from '@/shared/config/settings/meals'
import { useApp } from '@/frontend/hooks/app/useApp'
import { bandsOf } from '@/frontend/features/you/utils/meals/youMealBand'
import { YouMealDay } from '@/frontend/features/you/components/meals/YouMealDay'
import { YouMealSheet } from '@/frontend/features/you/components/meals/YouMealSheet'
import { useYouMeals } from '@/frontend/features/you/hooks/useYouMeals'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouMealsPageProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouMealsPage(_props: YouMealsPageProps): ReactElement {
  const { t, user } = useApp()
  const { mealSlots } = user.settings
  const [openId, setOpenId] = useState<string | null>(null)
  const { arrange } = useYouMeals()
  const bands = bandsOf(user.settings)
  const without = mealSlots.filter(({ id }) => !bands.some((band) => band.id === id))
  return (
    <>
      <YouMealDay bands={bands} keep={arrange} onOpen={setOpenId} />
      <div className="mt-28 grid gap-12">
        {without.map(({ id, name }) => (
          <UiRow key={id} title={name} value={t('you.meals.never')} hasChevron onClick={() => setOpenId(id)} />
        ))}
        {mealSlots.length < MOST_MEALS && (
          <UiButton icon="plus" onClick={() => setOpenId(`meal_${Date.now().toString(36)}`)}>
            {t('you.meals.add')}
          </UiButton>
        )}
      </div>
      {openId && <YouMealSheet key={openId} id={openId} onClose={() => setOpenId(null)} />}
    </>
  )
}
