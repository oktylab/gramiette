'use client'
import { type ReactElement, useState } from 'react'
import { AmountNutrition } from '@/components/food/amount/AmountNutrition'
import { AmountPart } from '@/components/food/amount/AmountPart'
import { missingWords, type Weighed } from '@/components/food/amount/weighed'
import { WeighedQuestion } from '@/components/food/amount/WeighedQuestion'
import { TypeInSold } from '@/components/food/editor/TypeInSold'
import { isForPrepared, type SheetFood, sheetFoodFromFood } from '@/components/food/item/sheetFood'
import { useOwnPortions } from '@/components/food/item/useOwnPortions'
import { FoodPicker } from '@/components/food/picker/FoodPicker'
import { Menu, Sheet, SheetFoot } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { unitOptions } from '@/page/format/unitOptions'
import { defaultAmount } from '@/rules/foods/portions'
import type { Amount } from '@/rules/nutrients/amounts'
import { type Line, lineNumbers, nameOf } from './line'

interface LineSheetProps {
  line: Line
  date: string
  onClose: () => void
  onChange: (change: Partial<Line>) => void
  onRemove: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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

interface LineFood {
  replaceWith: (food: SheetFood) => void
  weighed: Weighed
  weigh: (weighed: Weighed) => void
  missing: string | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function useLineFood(line: Line, onChange: (change: Partial<Line>) => void): LineFood {
  const { t, user } = useApp()
  const own = useOwnPortions()
  const { food, prepared } = line
  const [weighed, setWeighed] = useState<Weighed>(prepared === 'taken' ? 'prepared' : null)
  const imperial = user.unitSystem === 'imperial'

  function amountFor({ basis }: SheetFood): Amount {
    const { amount, unit } = line.amount
    const isShared = !unit.startsWith('serving') && unitOptions(basis, t, imperial).some(({ value }) => value === unit)
    return amount && isShared ? line.amount : defaultAmount(basis, imperial)
  }

  return {
    replaceWith: (other) => {
      setWeighed(null)
      onChange({
        food: { ...other, basis: own.join(other.foodId, other.basis) },
        amount: amountFor(other),
        prepared: isForPrepared(other) ? 'asks' : undefined,
      })
    },
    weighed,
    weigh: (next) => {
      setWeighed(next)
      onChange({ prepared: next === 'prepared' ? 'taken' : 'asks' })
    },
    missing: food && prepared ? missingWords(weighed, food.basis, t) : null,
  }
}
