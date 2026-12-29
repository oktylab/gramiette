'use client'
import { type ReactElement, useState } from 'react'
import { Field, Sheet, SheetFoot } from '@/components/ui'
import { LETTERS } from '@/config/letters'
import { savedMeals } from '@/contracts/savedMeals'
import { ask } from '@/page/api/ask'
import { useChange } from '@/page/api/useChange'
import { useApp } from '@/page/app/useApp'
import type { Meal } from './opened'

interface Props {
  meal: Meal
  onClose: () => void
}

// The contract takes no longer one.

export function SaveMealSheet({ meal, onClose }: Props): ReactElement {
  const { t } = useApp()
  const change = useChange()
  const [name, setName] = useState('')
  const [isBusy, setBusy] = useState(false)
  async function save(): Promise<void> {
    setBusy(true)
    const called = name.trim() || meal.name
    const body = { name: called, entryIds: meal.entries.map(({ id }) => id) }
    const isSaved = await change({
      changed: savedMeals,
      work: () => ask(savedMeals.save, { body }),
      done: t('today.saved'),
      about: called,
    })
    setBusy(false)
    if (isSaved) onClose()
  }
  return (
    <Sheet open onClose={onClose} title={t('today.meal.save')}>
      <Field label={t('today.meal.name')}>
        {(id) => (
          <input
            id={id}
            className="field"
            value={name}
            maxLength={LETTERS.savedMeal}
            placeholder={meal.name}
            onChange={(e) => setName(e.target.value)}
          />
        )}
      </Field>
      <SheetFoot label={t('today.meal.saveGo')} isOff={isBusy} onGo={save} />
    </Sheet>
  )
}
