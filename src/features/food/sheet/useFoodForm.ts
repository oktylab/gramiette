import { type Dispatch, type SetStateAction, useState } from 'react'
import { entryCall, type EntrySource, isForPrepared, type SheetFood, type Weighed, type Where } from '@/components/food'
import { diaryEntries, type Entry } from '@/contracts/diaryEntries'
import { foodRef } from '@/features/food/lines/lineCall'
import { useLogTo } from '@/features/food/useLogTo'
import { ask, invalidate } from '@/page/api/ask'
import { useSave } from '@/page/api/useSave'
import { type FoodAmount, useFoodAmount } from './amount/useFoodAmount'
import { tidyName } from '@/page/format/foodName'

interface Asked {
  food: SheetFood
  date: string
  meal: string
  entry?: Entry
  sourceKind?: EntrySource
  onClose: () => void
}

interface FoodFormState extends FoodAmount {
  at: Where
  setAt: Dispatch<SetStateAction<Where>>
  isGuess: boolean
  setGuess: Dispatch<SetStateAction<boolean>>
  /** what is weighed has to be said: the label states only the finished product */
  asks: boolean
  weighed: Weighed
  setWeighed: Dispatch<SetStateAction<Weighed>>
  /** "Add to Lunch" */
  label: string
  canSubmit: boolean
  submit: () => Promise<void>
}

// Adds the food to the diary, or changes the entry it was opened from.
export function useFoodForm({ food: given, date, meal, entry, sourceKind = 'search', onClose }: Asked): FoodFormState {
  const measured = useFoodAmount(given, entry)
  const { food, amount, result } = measured
  const [at, setAt] = useState(entry ? { date: entry.date, meal: entry.mealSlot } : { date, meal })
  const [isGuess, setGuess] = useState(entry?.estimated ?? false)
  const [weighed, setWeighed] = useState<Weighed>(null)
  const { saving, save } = useSave()
  const { label, isBusy, log } = useLogTo(at, onClose)
  const asks = !entry && isForPrepared(food)
  const isAnswered = !asks || weighed === 'prepared'

  async function submit(): Promise<void> {
    if (!amount.amount) return
    const input = { amount: amount.amount, unit: amount.unit, date: at.date, mealSlot: at.meal, estimated: isGuess }
    if (entry) {
      return save(async () => {
        await ask(diaryEntries.change, { params: { id: entry.id }, body: input })
        invalidate(diaryEntries)
        onClose()
      })
    }
    const foundBy = food.recipeId ? 'recipe' : sourceKind
    await log([entryCall({ ...input, sourceKind: foundBy, ...foodRef(food) })], tidyName(food.name))
  }

  return {
    ...measured,
    // the numbers of the drink are none of the powder
    result: isAnswered ? result : null,
    at,
    setAt,
    isGuess,
    setGuess,
    asks,
    weighed,
    setWeighed,
    label,
    canSubmit: !!result && isAnswered && !saving && !isBusy,
    submit,
  }
}
