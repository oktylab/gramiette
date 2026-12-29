'use client'
import { type ReactElement, useState } from 'react'
import { sheetFoodFromFood, WeighedQuestion } from '@/components/food'
import { FoodPicker } from '@/components/food/picker/FoodPicker'
import { Menu, Sheet, SheetFoot } from '@/components/ui'
import { TypeInSold } from '@/features/food/contribute/TypeInSold'
import { AmountNutrition } from '@/features/food/sheet/amount/AmountNutrition'
import { AmountPart } from '@/features/food/sheet/amount/AmountPart'
import { useApp } from '@/page/app/useApp'
import { type Line, lineNumbers, nameOf } from './line'
import { useLineFood } from './useLineFood'

interface LineSheetProps {
  line: Line
  date: string
  onClose: () => void
  onChange: (change: Partial<Line>) => void
  onRemove: () => void
}

export function LineSheet({ line, date, onClose, onChange, onRemove }: LineSheetProps): ReactElement {
  const { t, user } = useApp()
  const [isFinding, setFinding] = useState(false)
  const { food, split, prepared } = line
  const { replaceWith, weighed, weigh, missing } = useLineFood(line, onChange)
  const { nutrients = {}, flags } = lineNumbers(line) ?? {}

  const menu = (
    <Menu
      label={t('food.more')}
      items={[
        !split && { label: t('food.other'), icon: 'swap', onClick: () => setFinding(true) },
        { label: t('food.remove'), icon: 'trash', danger: true, onClick: onRemove },
      ]}
    />
  )
  return (
    <Sheet open onClose={onClose} title={<span className="clamp">{nameOf(line, user.locale)}</span>} action={menu}>
      <div className="fform">
        {food?.brand && <div className="small muted -mt-6 truncate">{food.brand}</div>}
        {food?.foodId && prepared && (
          <WeighedQuestion
            basis={food.basis}
            value={weighed}
            onChange={weigh}
            typeIn={<TypeInSold foodId={food.foodId} onMade={(made) => replaceWith(sheetFoodFromFood(made))} />}
          />
        )}
        {food && (
          <AmountPart food={food} basis={food.basis} value={line.amount} onChange={(amount) => onChange({ amount })} />
        )}
        <AmountNutrition nutrients={nutrients} flags={flags} about={line.isGuess} date={date} />
        <SheetFoot label={missing ?? t('food.done')} isOff={!!missing} onGo={onClose} />
        <FoodPicker
          open={isFinding}
          onClose={() => setFinding(false)}
          initialQuery={line.name}
          onPick={(other) => {
            setFinding(false)
            replaceWith(sheetFoodFromFood(other))
          }}
        />
      </div>
    </Sheet>
  )
}
