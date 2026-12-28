import { useState } from 'react'
import { isForPrepared, missingWords, type SheetFood, useOwnPortions, type Weighed } from '@/components/food'
import { useApp } from '@/page/app/useApp'
import type { Amount } from '@/features/food/amount'
import { unitOptions } from '@/page/format/unitOptions'
import { defaultAmount } from '@/rules/foods/defaultAmount'
import type { Line } from './line'

interface LineFood {
  replaceWith: (food: SheetFood) => void
  weighed: Weighed
  weigh: (weighed: Weighed) => void
  /** what the grey button asks for, when the values may be those of the finished drink */
  missing: string | null
}

export function useLineFood(line: Line, onChange: (change: Partial<Line>) => void): LineFood {
  const { t, user } = useApp()
  const own = useOwnPortions()
  const { food, prepared } = line
  const [weighed, setWeighed] = useState<Weighed>(prepared === 'taken' ? 'prepared' : null)
  const imperial = user.unitSystem === 'imperial'

  // The amount stays when the other food can be measured the same way.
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
