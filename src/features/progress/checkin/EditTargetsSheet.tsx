'use client'
import { type ReactElement, useState } from 'react'
import { NumField, Sheet, SheetFoot } from '@/components/ui'
import type { ReadyEnergy } from '@/contracts/energy'
import { kjToKcal } from '@/domain/units'
import { useApp } from '@/page/app/useApp'
import type { CheckInTargets } from './checkinActions'

const FIELDS = ['energy', 'protein', 'carbohydrate', 'fat'] as const
type Field = (typeof FIELDS)[number]

interface EditTargetsSheetProps {
  start: ReadyEnergy['proposed']
  onSave: (targets: CheckInTargets) => Promise<boolean>
  onClose: () => void
}

export function EditTargetsSheet({ start, onSave, onClose }: EditTargetsSheetProps): ReactElement {
  const { t, fmt, user } = useApp()
  const [typed, setTyped] = useState<Partial<Record<Field, number | null>>>(start)
  const [isBusy, setBusy] = useState(false)
  const { energy, protein, carbohydrate, fat } = typed

  async function save(kcal: number): Promise<void> {
    setBusy(true)
    const isDone = await onSave({
      energy: kcal,
      protein: protein ?? 0,
      carbohydrate: carbohydrate ?? 0,
      fat: fat ?? 0,
    })
    setBusy(false)
    if (isDone) onClose()
  }

  const shown = (field: Field): number | null => {
    const value = typed[field] ?? null
    return field === 'energy' && value !== null ? Math.round(fmt.energyValue(value)) : value
  }
  const stored = (field: Field, value: number | null): number | null =>
    field === 'energy' && value !== null && user.energyUnit === 'kj' ? kjToKcal(value) : value
  return (
    <Sheet open onClose={onClose} title={t('progress.edit.targets')}>
      {FIELDS.map((field) => (
        <div key={field} className="flex min-h-[56px] items-center justify-between gap-3">
          <span className="min-w-0">{t(`nutrient.${field}`)}</span>
          <NumField
            label={t(`nutrient.${field}`)}
            digits={5}
            unit={field === 'energy' ? fmt.energyUnit : 'g'}
            value={shown(field)}
            onChange={(value) => setTyped({ ...typed, [field]: stored(field, value) })}
          />
        </div>
      ))}
      <SheetFoot label={t('common.save')} isOff={isBusy || !energy} onGo={() => energy && save(energy)} />
    </Sheet>
  )
}
