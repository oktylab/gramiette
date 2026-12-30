'use client'
import { useRouter } from 'next/navigation'
import { type ReactElement, useState } from 'react'
import { type SheetFood, sheetFoodFromFood } from '@/components/food'
import { FormFoot } from '@/components/ui'
import { type Food, foods } from '@/contracts/foods'
import { FoodSheet } from '@/features/food/sheet/FoodSheet'
import { useWhere } from '@/features/food/useWhere'
import { ask } from '@/page/api/ask'
import { useApp } from '@/page/app/useApp'
import { goBack } from '@/page/gestures/pages/goBack'
import { ExtraFields } from './ExtraFields'
import { focusNext } from './focusNext'
import { type Draft, missingField } from './foodDraft'
import { NameFields } from './NameFields'
import { NutrientFields } from './NutrientFields'
import { ProblemNote } from './ProblemNote'
import { type Purpose, useFoodDraft } from './useFoodDraft'

interface FoodEditorProps {
  first: Draft
  purpose: Purpose
  /** takes the new food; without it its sheet opens, to log it at once */
  onMade?: (food: Food) => void
}

export function FoodEditor({ first, purpose, onMade }: FoodEditorProps): ReactElement {
  const { t } = useApp()
  const router = useRouter()
  const at = useWhere()
  const [made, setMade] = useState<SheetFood | null>(null)
  const { draft, change, isBusy, problem, save } = useFoodDraft(first, purpose, finish)
  const missing = missingField(draft)

  function finish(food: Food): void {
    if (onMade) return onMade(food)
    if (!purpose.editId) return setMade(sheetFoodFromFood(food))
    goBack(router, '/library')
  }
  function leave(): void {
    setMade(null)
    goBack(router, '/library')
  }
  // Without an answer nothing opens, and the barcode is still said to be taken.
  function show(id: string): void {
    ask(foods.get, { params: { id } }).then(
      ({ food }) => setMade(sheetFoodFromFood(food)),
      () => undefined,
    )
  }

  return (
    <>
      <form
        className="cols even"
        onSubmit={(event) => {
          event.preventDefault()
          if (!missing) return void save()
          const field = event.currentTarget.elements.namedItem(missing)
          if (field instanceof HTMLInputElement) field.focus()
        }}
        onKeyDownCapture={(event) => {
          if (event.key !== 'Enter' || !(event.target instanceof HTMLInputElement)) return
          event.preventDefault()
          event.stopPropagation()
          focusNext(event.currentTarget, event.target)
        }}
      >
        <div className="col form-col">
          <NameFields draft={draft} onChange={change} />
          <NutrientFields draft={draft} onChange={change} />
        </div>
        <div className="col form-col">
          <ExtraFields draft={draft} onChange={change} />
        </div>
        <FormFoot>
          {problem && <ProblemNote {...problem} onShow={show} />}
          <button className={missing ? 'btn' : 'btn primary'} disabled={isBusy}>
            {t(missing ? `food.missing.${missing}` : 'food.save')}
          </button>
        </FormFoot>
      </form>
      <FoodSheet
        open={!!made}
        onClose={leave}
        food={made}
        date={at.date}
        meal={at.meal}
        sourceKind={draft.barcode ? 'barcode' : 'search'}
      />
    </>
  )
}
