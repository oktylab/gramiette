import { type FormEvent, type ReactElement, useState } from 'react'
import { Menu, Row, Sheet, TimePill } from '@/components/ui'
import { LETTERS } from '@/config/letters'
import { useApp } from '@/page/app/useApp'
import { mealStarts } from '@/rules/meals/mealTimes'
import type { MealSlot } from './mealSlots'
import { useMeal } from './useMeal'

export function MealSheet({ meal, onClose }: { meal: MealSlot; onClose: () => void }): ReactElement {
  const { t, user } = useApp()
  const [typed, setTyped] = useState(meal.name)
  const { rename, setStart, move, remove } = useMeal(meal)
  const { mealSlots } = user.settings
  const at = mealSlots.findIndex(({ id }) => id === meal.id)
  // an empty name is not taken over
  const name = typed.trim() || meal.name

  function close(event?: FormEvent): void {
    event?.preventDefault()
    if (name !== meal.name) rename(name)
    onClose()
  }

  function takeOut(): void {
    onClose()
    void remove()
  }

  const menu = mealSlots.length > 1 && (
    <Menu
      label={t('common.more')}
      items={[
        at > 0 && { label: t('you.meals.up'), icon: 'arrowUp', onClick: () => move(-1, name) },
        at < mealSlots.length - 1 && { label: t('you.meals.down'), icon: 'arrowDown', onClick: () => move(1, name) },
        { label: t('you.meals.remove'), icon: 'trash', danger: true, onClick: takeOut },
      ]}
    />
  )
  return (
    <Sheet open onClose={() => close()} title={t('you.meals.list')} action={menu}>
      <form onSubmit={close}>
        <input
          className="field"
          value={typed}
          maxLength={LETTERS.mealSlot}
          autoComplete="off"
          aria-label={t('you.name')}
          onChange={({ target }) => setTyped(target.value)}
        />
        <div className="sect-b mt-3">
          <Row title={t('you.meals.from')}>
            <TimePill
              value={mealStarts(user.settings)[meal.id] ?? ''}
              none={t('you.meals.never')}
              label={t('you.meals.from')}
              onChange={setStart}
            />
          </Row>
        </div>
        <div className="sheet-foot">
          <button type="submit" className="btn primary" disabled={!typed.trim()}>
            {t('you.done')}
          </button>
        </div>
      </form>
    </Sheet>
  )
}
