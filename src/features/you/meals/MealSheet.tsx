import { type ReactElement, useState } from 'react'
import { Menu, Sheet, SheetFoot, TextField } from '@/components/ui'
import { LETTERS } from '@/config/letters'
import { useApp } from '@/page/app/useApp'
import type { MealDraft } from './mealDraft'
import { MealTimes } from './MealTimes'
import { useMeals } from './useMeals'

interface MealSheetProps {
  meal: MealDraft
  onClose: () => void
}

// Its name, its hours and its reminder. What was changed of a meal is kept however the sheet is closed; a new one is there
// only once it was added.
export function MealSheet({ meal, onClose }: MealSheetProps): ReactElement {
  const { t, user } = useApp()
  const { mealSlots } = user.settings
  const { keep, move, remove } = useMeals()
  const [draft, setDraft] = useState(meal)
  const at = mealSlots.findIndex(({ id }) => id === meal.id)
  const isNew = at < 0
  function done(): void {
    if (draft !== meal) keep(draft)
    onClose()
  }
  function takeOut(): void {
    onClose()
    void remove(meal)
  }
  const menu = !isNew && mealSlots.length > 1 && (
    <Menu
      label={t('common.more')}
      items={[
        at > 0 && { label: t('you.meals.up'), icon: 'arrowUp', onClick: () => move(draft, -1) },
        at < mealSlots.length - 1 && {
          label: t('you.meals.down'),
          icon: 'arrowDown',
          onClick: () => move(draft, 1),
        },
        { label: t('you.meals.remove'), icon: 'trash', danger: true, onClick: takeOut },
      ]}
    />
  )
  return (
    <Sheet open onClose={isNew ? onClose : done} title={t(isNew ? 'you.meals.add' : 'you.meals.list')} action={menu}>
      <TextField
        label={t('you.name')}
        value={draft.name}
        maxLength={LETTERS.mealSlot}
        autoFocus={isNew}
        onChange={(name) => setDraft({ ...draft, name })}
      />
      <MealTimes draft={draft} onChange={setDraft} />
      <SheetFoot label={t(isNew ? 'you.meals.add' : 'you.done')} isOff={!draft.name.trim()} onGo={done} />
    </Sheet>
  )
}
