import { type ReactElement, useState } from 'react'
import { FoodAmountNutrition } from '@/frontend/components/foods/amount/FoodAmountNutrition'
import { FoodAmountPart } from '@/frontend/components/foods/amount/FoodAmountPart'
import { FoodWeighedQuestion } from '@/frontend/components/foods/amount/FoodWeighedQuestion'
import { FoodSoldButton } from '@/frontend/components/foods/editor/FoodSoldButton'
import { FoodPickerSheet } from '@/frontend/components/foods/picker/FoodPickerSheet'
import { FoodFormBody } from '@/frontend/components/foods/sheet/FoodFormBody'
import { UiMenu, UiSheet, UiSheetFoot } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useFoodLineFood } from '@/frontend/hooks/foods/sheet/useFoodLineFood'
import { type FoodLine, lineNumbers, nameOf } from '@/frontend/utils/foods/foodLines'
import { sheetFoodFromFood } from '@/frontend/utils/foods/foodSheetFood'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodLineSheetProps {
  line: FoodLine
  date: string
  onClose: () => void
  onChange: (change: Partial<FoodLine>) => void
  onRemove: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodLineSheet({ line, date, onClose, onChange, onRemove }: FoodLineSheetProps): ReactElement {
  const { t, user } = useApp()
  const [isFinding, setIsFinding] = useState(false)
  const { food, prepared } = line
  const { replaceWith, weighed, weigh, missing } = useFoodLineFood(line, onChange)
  const { nutrients = {}, flags } = lineNumbers(line) ?? {}
  const menu = (
    <UiMenu
      label={t('common.more')}
      items={[
        { label: t('food.other'), icon: 'swap', onClick: () => setIsFinding(true) },
        { label: t('food.remove'), icon: 'trash', danger: true, onClick: onRemove },
      ]}
    />
  )
  return (
    <UiSheet
      isOpen
      onClose={onClose}
      title={<span className="line-clamp-2">{nameOf(line, user.locale)}</span>}
      action={menu}
    >
      <FoodFormBody>
        {food?.brand && <div className="-me-cut -mt-24 truncate pe-cut text-14/1.42 text-label-2">{food.brand}</div>}
        {food?.foodId && prepared && (
          <FoodWeighedQuestion
            basis={food.basis}
            value={weighed}
            onChange={weigh}
            typeIn={<FoodSoldButton foodId={food.foodId} onMade={(made) => replaceWith(sheetFoodFromFood(made))} />}
          />
        )}
        {food && (
          <FoodAmountPart
            food={food}
            basis={food.basis}
            value={line.amount}
            onChange={(amount) => onChange({ amount })}
          />
        )}
        <FoodAmountNutrition nutrients={nutrients} flags={flags} isAbout={line.isGuess} date={date} />
        <UiSheetFoot label={missing ?? t('food.done')} isOff={!!missing} onGo={onClose} />
        <FoodPickerSheet
          isOpen={isFinding}
          onClose={() => setIsFinding(false)}
          initialQuery={line.name}
          onPick={(other) => {
            setIsFinding(false)
            replaceWith(sheetFoodFromFood(other))
          }}
        />
      </FoodFormBody>
    </UiSheet>
  )
}
