import type { ReactElement } from 'react'
import { Stepper } from '@/components/ui'
import { ENERGY } from '@/config/settings/energy'
import { clamp } from '@/domain/numbers'
import { useApp } from '@/page/app/useApp'
import { gramsPerKg, type Macros, type PerKg } from './macroMaths'

const LIMITS = { protein: ENERGY.specs.proteinPerKg, fat: ENERGY.specs.fatPerKg }
const TYPED = ['protein', 'fat'] as const

interface SplitByWeightProps {
  energy: number
  kg: number
  rates: PerKg
  onChange: (rates: PerKg) => void
  onSplit: (macros: Macros, perKg: PerKg) => void
}

export function SplitByWeight({ energy, kg, rates, onChange, onSplit }: SplitByWeightProps): ReactElement {
  const { t } = useApp()
  const within = (macro: keyof PerKg): number => clamp(rates[macro], LIMITS[macro].min, LIMITS[macro].max)

  function apply(): void {
    const perKg = { protein: within('protein'), fat: within('fat') }
    onSplit(gramsPerKg(energy, kg, perKg), perKg)
  }

  return (
    <>
      <div className="grid gap-3">
        {TYPED.map((macro) => (
          <Stepper
            key={macro}
            label={t(`nutrient.${macro}`)}
            unit="g/kg"
            step={0.1}
            min={LIMITS[macro].min}
            max={LIMITS[macro].max}
            value={rates[macro]}
            onChange={(value) => onChange({ ...rates, [macro]: value ?? LIMITS[macro].min })}
          />
        ))}
      </div>
      <button type="button" className="btn primary mt-5" onClick={apply}>
        {t('you.targets.style.apply')}
      </button>
    </>
  )
}
