import type { ReactElement } from 'react'
import { NumberField } from '@/components/ui'
import type { MeasureKind } from '@/domain/body'
import type { Measurements } from '@/features/progress/data/useMeasurements'
import { useApp } from '@/page/app/useApp'

export interface MeasureFieldProps {
  kind: MeasureKind
  measured: Measurements
  value: number | null
  onChange: (value: number | null) => void
}

// One place of the body, with what was measured there last time in grey.
export function MeasureField({ kind, measured, value, onChange }: MeasureFieldProps): ReactElement {
  const { t, fmt } = useApp()
  const last = measured.latest(kind)
  const name = t(`progress.kind.${kind}`)
  return (
    <div className="flex min-h-[56px] items-center justify-between gap-3">
      <span className="min-w-0">{name}</span>
      <NumberField
        label={name}
        unit={measured.unit(kind)}
        value={value}
        placeholder={last && fmt.num(measured.toShown(kind, last.value), 1)}
        onChange={onChange}
      />
    </div>
  )
}
