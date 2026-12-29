'use client'
import { SheetFoot } from '@/components/ui'
import type { ReactElement } from 'react'
import Link from 'next/link'
import { type EntrySource, missingWords, type SheetFood, WeighedQuestion } from '@/components/food'
import type { Entry } from '@/contracts/diaryEntries'
import { WherePills } from '@/features/food/WherePills'
import { whereQuery } from '@/features/food/whereQuery'
import { useApp } from '@/page/app/useApp'
import { AboutFood } from './facts/AboutFood'
import { AllNutrients } from './facts/AllNutrients'
import { AmountNutrition } from './amount/AmountNutrition'
import { AmountPart } from './amount/AmountPart'
import { FoodHead } from './FoodHead'
import { FoodNote } from './facts/FoodNote'
import { useFoodForm } from './useFoodForm'

interface FoodFormProps {
  food: SheetFood
  date: string
  meal: string
  /** given: it changes this entry instead of adding one */
  entry?: Entry
  /** the screen under it says which meal and day */
  placed?: boolean
  sourceKind?: EntrySource
  onClose: () => void
  headingId?: string
}

export function FoodForm(props: FoodFormProps): ReactElement {
  const { entry, placed, onClose, headingId } = props
  const { t } = useApp()
  const form = useFoodForm(props)
  const { food, basis, amount, setAmount, result, at, isGuess } = form
  const { nutrients = {}, flags, equivalent = null } = result ?? {}
  const missing = form.asks ? missingWords(form.weighed, basis, t) : null
  const action = placed ? form.label : t(entry ? 'food.save' : 'food.log')
  const typeIn = food.foodId && (
    <Link className="btn xs" href={`/contribute?sold=${food.foodId}&${whereQuery(at)}`}>
      {t('food.weigh.type')}
    </Link>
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
