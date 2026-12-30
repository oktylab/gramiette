import { type ReactElement, useState } from 'react'
import { Menu, Sheet, SheetFoot, TextField } from '@/components/ui'
import { LETTERS } from '@/config/letters'
import { PictureTile } from '@/features/food'
import { useApp } from '@/page/app/useApp'
import { mealIcon } from '@/rules/meals/mealIcon'
import { bandsOf, withNew } from './mealBands'
import { draftOf } from './mealDraft'
import { MealTimes } from './MealTimes'
import { useMeals } from './useMeals'

interface MealSheetProps {
  id: string
  onClose: () => void
}

// Its name, its hours and its reminder. What was changed of a meal is kept however the sheet is closed; a new one is there
// only once it was added.
export function MealSheet({ id, onClose }: MealSheetProps): ReactElement {
  const { t, user } = useApp()
  const { mealSlots } = user.settings
  const { keep, remove } = useMeals()
  const [first] = useState(() => {
    const bands = bandsOf(user.settings)
    const isThere = bands.some((band) => band.id === id)
    return { meal: draftOf(user.settings, id), bands: isThere ? bands : withNew(bands, id) }
  })
  const [meal, setMeal] = useState(first.meal)
  const [bands, setBands] = useState(first.bands)
  const isNew = !mealSlots.some((slot) => slot.id === id)
  function done(): void {
    if (isNew || meal !== first.meal || bands !== first.bands) keep(meal, bands)
    onClose()
  }
  function takeOut(): void {
    onClose()
    void remove(first.meal)
  }
  const menu = !isNew && mealSlots.length > 1 && (
    <Menu
      label={t('common.more')}
      items={[{ label: t('you.meals.remove'), icon: 'trash', danger: true, onClick: takeOut }]}
    />
  )
  return (
    <Sheet open onClose={isNew ? onClose : done} title={t(isNew ? 'you.meals.add' : 'you.meals.list')} action={menu}>
      <div className="fnamed">
        <PictureTile
          icon={meal.icon ?? null}
          usual={mealIcon({ name: meal.name })}
          onIcon={(icon) => setMeal({ ...meal, icon: icon ?? undefined })}
        />
        <TextField
          label={t('you.name')}
          value={meal.name}
          maxLength={LETTERS.mealSlot}
          autoFocus={isNew}
          onChange={(name) => setMeal({ ...meal, name })}
        />
      </div>
      <MealTimes meal={meal} bands={bands} onMeal={setMeal} onBands={setBands} />
      <SheetFoot label={t(isNew ? 'you.meals.add' : 'you.done')} isOff={!meal.name.trim()} onGo={done} />
    </Sheet>
  )
}
