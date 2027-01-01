import { useMutation } from '@tanstack/react-query'
import { type Dispatch, type SetStateAction, useState } from 'react'
import type { Entry } from '@/shared/schemas/diary/diaryEntries'
import { type FoodAmount, useFoodAmount } from '@/frontend/hooks/foods/amount/useFoodAmount'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useFoodLog } from '@/frontend/hooks/foods/log/useFoodLog'
import { entryCall } from '@/frontend/services/foods/foodLogFood'
import { type FoodEntrySource, foodRef, foundAs, type FoodWhere } from '@/frontend/utils/foods/foodEntry'
import { isForPrepared, type FoodSheetFood } from '@/frontend/utils/foods/foodSheetFood'
import type { FoodWeighed } from '@/frontend/utils/foods/foodWeighed'
import { foodName } from '@/frontend/utils/format/formatFoodName'
import { diaryMutations } from '@/frontend/queries/diaryMutations'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodFormAsked {
  food: FoodSheetFood
  date: string
  meal: string
  entry?: Entry | undefined
  sourceKind?: FoodEntrySource | undefined
  onClose: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodFormState extends FoodAmount {
  at: FoodWhere
  setAt: Dispatch<SetStateAction<FoodWhere>>
  isGuess: boolean
  setIsGuess: Dispatch<SetStateAction<boolean>>
  isAsking: boolean
  weighed: FoodWeighed
  setWeighed: Dispatch<SetStateAction<FoodWeighed>>
  label: string
  canSubmit: boolean
  submit: () => Promise<void>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useFoodForm(asked: FoodFormAsked): FoodFormState {
  const { user } = useApp()
  const { food: given, date, meal, entry, sourceKind = 'search', onClose } = asked
  const measured = useFoodAmount(given, entry)
  const { food, amount, result } = measured
  const [at, setAt] = useState(entry ? { date: entry.date, meal: entry.mealSlot } : { date, meal })
  const [isGuess, setIsGuess] = useState(entry?.estimated ?? false)
  const [weighed, setWeighed] = useState<FoodWeighed>(null)
  const { mutate: change, isPending } = useMutation({ ...diaryMutations.change(), onSuccess: onClose })
  const { label, isBusy, log } = useFoodLog(at, onClose)
  const isAsking = !entry && isForPrepared(food)
  const isAnswered = !isAsking || weighed === 'prepared'

  async function submit(): Promise<void> {
    if (!amount.amount) return
    const input = { amount: amount.amount, unit: amount.unit, date: at.date, mealSlot: at.meal, estimated: isGuess }
    if (entry) return change({ id: entry.id, ...input })
    await log(
      [entryCall({ ...input, sourceKind: foundAs(food, sourceKind), ...foodRef(food) })],
      foodName(food, user.locale),
      { icon: food.icon, photo: food.imageUrl ?? null },
    )
  }

  return {
    ...measured,
    result: isAnswered ? result : null,
    ...{ at, setAt, isGuess, setIsGuess, isAsking, weighed, setWeighed, label, submit },
    canSubmit: !!result && isAnswered && !isPending && !isBusy,
  }
}
