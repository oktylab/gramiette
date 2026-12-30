'use client'
import { type ReactElement, useState } from 'react'
import { Sheet, SheetFoot, TextField } from '@/components/ui'
import { LETTERS } from '@/config/limits'
import { recipes } from '@/contracts/recipes'
import type { Meal } from '@/features/today/day/opened'
import { ask } from '@/page/api/request'
import { useChange } from '@/page/api/useChange'
import { useApp } from '@/page/app/useApp'

interface SaveMealSheetProps {
  meal: Meal
  onClose: () => void
}

export function SaveMealSheet({ meal, onClose }: SaveMealSheetProps): ReactElement {
  const { t } = useApp()
  const change = useChange()
  const [name, setName] = useState('')
  const [isBusy, setBusy] = useState(false)
  async function save(): Promise<void> {
    setBusy(true)
    const called = name.trim() || meal.name
    const body = { name: called, entryIds: meal.entries.map(({ id }) => id) }
    const isSaved = await change({
      changed: recipes,
      work: () => ask(recipes.saveEaten, { body }),
      done: t('today.saved'),
      about: called,
    })
    setBusy(false)
    if (isSaved) onClose()
  }
  return (
    <Sheet open onClose={onClose} title={t('today.meal.save')}>
      <TextField
        label={t('today.meal.name')}
        value={name}
        maxLength={LETTERS.recipeName}
        placeholder={meal.name}
        onChange={setName}
      />
      <SheetFoot label={t('today.meal.saveGo')} isOff={isBusy} onGo={save} />
    </Sheet>
  )
}
