import type { ReactElement } from 'react'
import { UiNumberField } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { BodyMeasurements } from '@/frontend/hooks/body/useBodyMeasurements'
import type { MeasureKind } from '@/shared/enums/body'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface BodyMeasureFieldsProps {
  kinds: readonly MeasureKind[]
  measured: BodyMeasurements
  typed: Partial<Record<MeasureKind, number | null>>
  onChange: (kind: MeasureKind, value: number | null) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function BodyMeasureFields({ kinds, measured, typed, onChange }: BodyMeasureFieldsProps): ReactElement[] {
  const { t, fmt } = useApp()
  return kinds.map((kind) => {
    const last = measured.latest(kind)
    const name = t(`progress.kind.${kind}`)
    return (
      <div key={kind} className="flex min-h-56 items-center justify-between gap-12">
        <span className="min-w-0">{name}</span>
        <UiNumberField
          label={name}
          unit={measured.unit(kind)}
          value={typed[kind] ?? null}
          placeholder={last && fmt.num(measured.toShown(kind, last.value), 1)}
          onChange={(value) => onChange(kind, value)}
        />
      </div>
    )
  })
}
