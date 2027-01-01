import { type ReactElement, useState } from 'react'
import { UiMenu, UiSheet, UiSheetFoot, UiTextField } from '@/frontend/components/ui'
import { LETTERS } from '@/shared/config/foods/limits'
import { FoodNamed } from '@/frontend/components/foods/picture/FoodNamed'
import { useApp } from '@/frontend/hooks/app/useApp'
import { youMealIcon } from '@/frontend/features/you/utils/meals/youMealIcon'
import { bandsOf, withNew } from '@/frontend/features/you/utils/meals/youMealBand'
import { draftOf, type YouMealDraft } from '@/frontend/features/you/utils/meals/youMealDraft'
import { YouMealTimes } from './YouMealTimes'
import { useYouMeals } from '@/frontend/features/you/hooks/useYouMeals'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouMealSheetProps {
  id: string
  onClose: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouMealSheet({ id, onClose }: YouMealSheetProps): ReactElement {
  const { t, user } = useApp()
  const { mealSlots } = user.settings
  const { keep, remove } = useYouMeals()
  const [draft, setDraft] = useState(() => {
    const now = bandsOf(user.settings)
    const isThere = now.some((band) => band.id === id)
    const saved = { meal: draftOf(user.settings, id), bands: isThere ? now : withNew(now, id) }
    return { ...saved, saved, isThere }
  })
  const { meal, bands, saved, isThere } = draft
  const setMeal = (next: YouMealDraft): void => setDraft({ ...draft, meal: next })
  const isNew = !mealSlots.some((slot) => slot.id === id)
  const isChanged = meal !== saved.meal || bands !== saved.bands
  function save(): void {
    keep(meal, bands)
    onClose()
  }
  function takeOut(): void {
    onClose()
    void remove(saved.meal)
  }
  const menu = !isNew && mealSlots.length > 1 && (
    <UiMenu
      label={t('common.more')}
      items={[{ label: t('you.meals.remove'), icon: 'trash', danger: true, onClick: takeOut }]}
    />
  )
  return (
    <UiSheet
      isOpen
      onClose={!isNew && isChanged ? save : onClose}
      title={t(isNew ? 'you.meals.add' : 'you.meals.list')}
      action={menu}
    >
      <FoodNamed
        icon={meal.icon ?? null}
        usual={youMealIcon({ name: meal.name })}
        onIcon={(icon) => setMeal({ ...meal, icon: icon ?? undefined })}
      >
        <UiTextField
          label={t('you.name')}
          value={meal.name}
          maxLength={LETTERS.mealSlot}
          autoFocus={isNew}
          onChange={(name) => setMeal({ ...meal, name })}
        />
      </FoodNamed>
      <YouMealTimes
        meal={meal}
        bands={bands}
        onMeal={setMeal}
        onBands={(next) => setDraft({ ...draft, bands: next })}
      />
      <UiSheetFoot
        label={t(isNew ? 'you.meals.add' : 'common.done')}
        isOff={!meal.name.trim()}
        onGo={isNew || isChanged || !isThere ? save : onClose}
      />
    </UiSheet>
  )
}
