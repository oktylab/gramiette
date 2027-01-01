import type { ReactElement } from 'react'
import { BodyHeightField } from '@/frontend/components/body/BodyHeightField'
import { UiNumberField, UiRuler, UiTextField, UiNumberGroup } from '@/frontend/components/ui'
import { BODY_USUAL } from '@/frontend/config/body'
import type { YouFigure, YouText } from '@/frontend/features/you/schemas/youSettings'
import { useApp } from '@/frontend/hooks/app/useApp'
import { heightRuler } from '@/frontend/utils/body/bodyHeightText'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouTypedFieldProps {
  setting: YouText | YouFigure
  value: string | number | null
  onChange: (value: string | number | null) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouTypedField({ setting, value, onChange }: YouTypedFieldProps): ReactElement {
  const { fmt, user } = useApp()
  const { title: label } = setting
  if (setting.kind === 'text')
    return <UiTextField autoFocus label={label} value={String(value)} maxLength={setting.most} onChange={onChange} />
  const { field, min, max } = setting
  const figure = typeof value === 'number' ? value : null
  switch (field) {
    case 'birthYear': {
      const usual = new Date().getFullYear() - BODY_USUAL.age
      return (
        <UiNumberGroup look="amount">
          <UiNumberField look="large" label={label} placeholder="" value={figure} onChange={onChange} />
          <UiRuler value={figure ?? usual} min={min} max={max} step={1} show={String} onChange={onChange} />
        </UiNumberGroup>
      )
    }
    case 'heightCm':
      return (
        <UiNumberGroup look="amount">
          <BodyHeightField look="large" isQuiet label={label} cm={figure} onChange={onChange} />
          <UiRuler {...heightRuler(figure ?? BODY_USUAL.heightCm, user.unitSystem === 'imperial', onChange)} />
        </UiNumberGroup>
      )
    case 'restingKcal':
      return (
        <UiNumberField
          hasFocus
          look="large"
          label={label}
          unit={fmt.energyUnit}
          value={figure === null ? null : Math.round(fmt.energyValue(figure))}
          onChange={(typed) => onChange(typed === null ? null : typed / fmt.energyValue(1))}
        />
      )
  }
}
