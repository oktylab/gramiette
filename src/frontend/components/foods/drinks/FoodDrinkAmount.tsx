import type { ReactElement } from 'react'
import { FoodAmountChips } from '@/frontend/components/foods/amount/FoodAmountChips'
import { UiAmountStepper } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodDrinkAmountProps {
  ml: number | null
  sizes: readonly number[]
  onChange: (ml: number | null) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodDrinkAmount({
  ml,
  sizes: [smallest = 0, ...larger],
  onChange,
}: FoodDrinkAmountProps): ReactElement {
  const { t, fmt } = useApp()
  const isMetric = fmt.volumeUnit === 'ml'
  const stepMl = smallest <= 40 ? 10 : 50
  return (
    <div className="grid gap-12 [@media(max-height:800px)]:[--ruler-gap:0px] [@media(max-height:800px)]:[--ruler-long:20px]">
      <UiAmountStepper
        value={ml === null ? null : fmt.fromMl(ml)}
        onChange={(typed) => onChange(typed === null ? null : Math.round(fmt.toMl(typed)))}
        step={isMetric ? stepMl : 1}
        lines={isMetric ? { step: 10, ten: 10 } : { step: 0.25, ten: 4 }}
        max={fmt.fromMl(5000)}
        ariaLabel={t('food.amount')}
        unit={fmt.volumeUnit}
      />
      <FoodAmountChips
        options={[smallest, ...larger].map((size) => ({
          label: fmt.volume(size),
          isOn: size === ml,
          onPick: () => onChange(size),
        }))}
      />
    </div>
  )
}
