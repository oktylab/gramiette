import type { ReactElement } from 'react'
import { Stepper } from '@/components/ui'
import { sum } from '@/domain/numbers'
import { useApp } from '@/page/app/useApp'
import { gramsOf, MACROS, type Macros } from './macroMaths'

interface SplitPercentsProps {
  energy: number
  percents: Macros
  onChange: (percents: Macros) => void
  onSplit: (macros: Macros) => void
}

export function SplitPercents({ energy, percents, onChange, onSplit }: SplitPercentsProps): ReactElement {
  const { t, fmt } = useApp()
  const total = sum(MACROS.map((macro) => percents[macro]))
  return (
    <>
      <div className="grid gap-3">
        {MACROS.map((macro) => (
          <Stepper
            key={macro}
            label={t(`nutrient.${macro}`)}
            unit="%"
            step={5}
            max={100}
            value={percents[macro]}
            onChange={(value) => onChange({ ...percents, [macro]: Math.min(100, Math.round(value ?? 0)) })}
          />
        ))}
      </div>
      <button
        type="button"
        className="btn primary mt-5"
        disabled={total !== 100}
        onClick={() => onSplit(gramsOf(energy, percents))}
      >
        {total === 100 ? t('you.targets.style.apply') : t('you.targets.style.sum', { pct: fmt.num(total, 0) })}
      </button>
    </>
  )
}
