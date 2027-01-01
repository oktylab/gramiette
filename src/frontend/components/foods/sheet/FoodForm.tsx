import type { ReactElement } from 'react'
import type { Entry } from '@/shared/schemas/diary/diaryEntries'
import { FoodAmountNutrition } from '@/frontend/components/foods/amount/FoodAmountNutrition'
import { FoodAmountPart } from '@/frontend/components/foods/amount/FoodAmountPart'
import { FoodOwnPortion } from '@/frontend/components/foods/amount/FoodOwnPortion'
import { FoodWeighedQuestion } from '@/frontend/components/foods/amount/FoodWeighedQuestion'
import { FoodAllNutrients } from '@/frontend/components/foods/facts/FoodAllNutrients'
import { FoodAbout } from '@/frontend/components/foods/facts/FoodAbout'
import { FoodNote } from '@/frontend/components/foods/facts/FoodNote'
import { FoodWherePills } from '@/frontend/components/foods/log/FoodWherePills'
import { UiSheetFoot, UiButton } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useFoodForm } from '@/frontend/hooks/foods/sheet/useFoodForm'
import { type FoodEntrySource, whereQuery } from '@/frontend/utils/foods/foodEntry'
import type { FoodSheetFood } from '@/frontend/utils/foods/foodSheetFood'
import { missingWords } from '@/frontend/utils/foods/foodWeighed'
import { FoodHead } from './FoodHead'
import { FoodFormBody } from './FoodFormBody'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodFormProps {
  food: FoodSheetFood
  date: string
  meal: string
  entry?: Entry | undefined
  isPlaced?: boolean
  sourceKind?: FoodEntrySource | undefined
  onClose: () => void
  headingId?: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodForm(props: FoodFormProps): ReactElement {
  const { entry, isPlaced, onClose, headingId } = props
  const { t } = useApp()
  const form = useFoodForm(props)
  const { food, basis, amount, setAmount, result, at, isGuess } = form
  const { nutrients = {}, flags, equivalent = null } = result ?? {}
  const missing = form.isAsking ? missingWords(form.weighed, basis, t) : null
  const action = isPlaced ? form.label : t(entry ? 'common.save' : 'food.log')
  const typeIn = food.foodId && (
    <UiButton size="small" href={`/contribute?sold=${food.foodId}&${whereQuery(at)}`}>
      {t('food.weigh.type')}
    </UiButton>
  )
  return (
    <FoodFormBody>
      <FoodHead food={food} entry={entry} onClose={onClose} headingId={headingId} />
      {form.isAsking ? (
        <FoodWeighedQuestion basis={basis} value={form.weighed} onChange={form.setWeighed} typeIn={typeIn} />
      ) : (
        <FoodNote food={food} />
      )}
      <FoodAmountPart food={food} basis={basis} value={amount} onChange={setAmount} />
      <FoodAmountNutrition
        nutrients={nutrients}
        flags={flags}
        isAbout={isGuess}
        weight={amount.unit === 'g' || amount.unit === 'ml' ? null : equivalent}
        date={at.date}
        already={entry?.date === at.date ? entry.nutrients : undefined}
      />
      {!isPlaced && <FoodWherePills at={at} onChange={form.setAt} />}
      <div className="grid gap-group">
        <FoodAllNutrients nutrients={nutrients} flags={flags} date={at.date} />
        <FoodAbout food={food} isLogged={!!entry} onFood={form.setFood} isGuess={isGuess} onGuess={form.setIsGuess}>
          <FoodOwnPortion
            foodId={food.foodId}
            basis={basis}
            unit={amount.unit}
            weight={equivalent}
            onAmount={setAmount}
          />
        </FoodAbout>
      </div>
      <UiSheetFoot label={missing ?? action} isOff={!form.canSubmit} onGo={form.submit} />
    </FoodFormBody>
  )
}
