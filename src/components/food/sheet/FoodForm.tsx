'use client'
import { type Dispatch, type ReactElement, type SetStateAction, useState } from 'react'
import { entryCall } from '@/components/food/log/logFood'
import { type EntrySource, type Where, foodRef, whereQuery } from '@/components/food/log/entry'
import { isForPrepared, type SheetFood } from '@/components/food/item/sheetFood'
import { missingWords, type Weighed } from '@/components/food/amount/weighed'
import { WeighedQuestion } from '@/components/food/amount/WeighedQuestion'
import { AmountNutrition } from '@/components/food/amount/AmountNutrition'
import { AmountPart } from '@/components/food/amount/AmountPart'
import { type FoodAmount, useFoodAmount } from '@/components/food/amount/useFoodAmount'
import { AboutFood } from '@/components/food/facts/AboutFood'
import { AllNutrients } from '@/components/food/facts/AllNutrients'
import { FoodNote } from '@/components/food/facts/FoodNote'
import { useLogTo } from '@/components/food/log/useLogTo'
import { WherePills } from '@/components/food/log/WherePills'
import { PageLink, SheetFoot } from '@/components/ui'
import { diaryEntries, type Entry } from '@/contracts/diaryEntries'
import { invalidate } from '@/page/api/invalidate'
import { ask } from '@/page/api/request'
import { useSave } from '@/page/api/useSave'
import { useApp } from '@/page/app/useApp'
import { tidyName } from '@/page/format/foodName'
import { FoodHead } from './FoodHead'

interface FoodFormProps {
  food: SheetFood
  date: string
  meal: string
  entry?: Entry
  placed?: boolean
  sourceKind?: EntrySource
  onClose: () => void
  headingId?: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodForm(props: FoodFormProps): ReactElement {
  const { entry, placed, onClose, headingId } = props
  const { t } = useApp()
  const form = useFoodForm(props)
  const { food, basis, amount, setAmount, result, at, isGuess } = form
  const { nutrients = {}, flags, equivalent = null } = result ?? {}
  const missing = form.asks ? missingWords(form.weighed, basis, t) : null
  const action = placed ? form.label : t(entry ? 'food.save' : 'food.log')
  const typeIn = food.foodId && (
    <PageLink className="btn sm" href={`/contribute?sold=${food.foodId}&${whereQuery(at)}`}>
      {t('food.weigh.type')}
    </PageLink>
  )
  return (
    <div className="fform">
      <FoodHead food={food} entry={entry} onClose={onClose} headingId={headingId} />
      {form.asks ? (
        <WeighedQuestion basis={basis} value={form.weighed} onChange={form.setWeighed} typeIn={typeIn} />
      ) : (
        <FoodNote food={food} />
      )}
      <AmountPart food={food} basis={basis} value={amount} onChange={setAmount} />
      <AmountNutrition
        nutrients={nutrients}
        flags={flags}
        about={isGuess}
        weight={amount.unit === 'g' || amount.unit === 'ml' ? null : equivalent}
        date={at.date}
        already={entry?.date === at.date ? entry.nutrients : undefined}
      />
      {!placed && <WherePills at={at} onChange={form.setAt} />}
      <div className="grid gap-[var(--gap)]">
        <AllNutrients nutrients={nutrients} flags={flags} date={at.date} />
        <AboutFood
          food={food}
          isLogged={!!entry}
          onFood={form.setFood}
          isGuess={isGuess}
          onGuess={form.setGuess}
          portion={{ basis, unit: amount.unit, weight: equivalent, onAmount: setAmount }}
        />
      </div>
      <SheetFoot label={missing ?? action} isOff={!form.canSubmit} onGo={form.submit} />
    </div>
  )
}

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
  asks: boolean
  weighed: Weighed
  setWeighed: Dispatch<SetStateAction<Weighed>>
  label: string
  canSubmit: boolean
  submit: () => Promise<void>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function useFoodForm({ food: given, date, meal, entry, sourceKind = 'search', onClose }: Asked): FoodFormState {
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
