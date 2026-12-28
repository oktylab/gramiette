'use client'
import type { ReactElement } from 'react'
import { AmountField } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { type MacroCode, MACROS } from './macros'

type Code = MacroCode | 'energy'

interface MacroFieldsProps {
  /** the energy in the person's own unit */
  values: Partial<Record<Code, number | null>>
  onChange: (code: Code, value: number | null) => void
  autoFocus?: boolean
  /** in the empty field of the energy */
  energyHint?: string
}

// The energy large, protein, carbs and fat beside each other.
export function MacroFields(props: MacroFieldsProps): ReactElement {
  const { values, onChange, autoFocus, energyHint = '0' } = props
  const { t, fmt } = useApp()
  return (
    <>
      <label className="fquick-e">
        <AmountField
          className="num"
          autoFocus={autoFocus}
          value={values.energy ?? null}
          onChange={(value) => onChange('energy', value)}
          ariaLabel={t('nutrient.energy')}
          placeholder={energyHint}
        />
        <span className="muted">{fmt.energyUnit}</span>
      </label>
      <div className="fthree">
        {MACROS.map(({ key }) => (
          <label key={key} className="grid min-w-0 gap-1.5">
            <span className="small muted truncate">{t(`nutrient.${key}`)}, g</span>
            <AmountField
              className="field num"
              value={values[key] ?? null}
              onChange={(value) => onChange(key, value)}
              ariaLabel={t(`nutrient.${key}`)}
            />
          </label>
        ))}
      </div>
    </>
  )
}
