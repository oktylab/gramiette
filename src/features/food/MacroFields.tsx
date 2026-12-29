'use client'
import type { ReactElement } from 'react'
import { NumberField } from '@/components/ui'
import { MACRO_CODES, type MacroCode } from '@/domain/macros'
import { useApp } from '@/page/app/useApp'

type Code = MacroCode | 'energy'

interface MacroFieldsProps {
  /** the energy in the person's own unit */
  values: Partial<Record<Code, number | null>>
  onChange: (code: Code, value: number | null) => void
  autoFocus?: boolean
  /** in the empty field of the energy */
  energyHint?: string | null
}

// The energy large, protein, carbs and fat beside each other.
export function MacroFields(props: MacroFieldsProps): ReactElement {
  const { values, onChange, autoFocus, energyHint } = props
  const { t, fmt } = useApp()
  return (
    <>
      <NumberField
        look="large"
        takesSums
        autoFocus={autoFocus}
        label={t('nutrient.energy')}
        value={values.energy ?? null}
        onChange={(value) => onChange('energy', value)}
        placeholder={energyHint}
        unit={fmt.energyUnit}
      />
      <div className="fthree">
        {MACRO_CODES.map((code) => (
          <div key={code} className="grid min-w-0 gap-1.5">
            <span className="small muted truncate">{t(`nutrient.${code}`)}</span>
            <NumberField
              look="wide"
              takesSums
              label={t(`nutrient.${code}`)}
              value={values[code] ?? null}
              onChange={(value) => onChange(code, value)}
              unit="g"
            />
          </div>
        ))}
      </div>
    </>
  )
}
