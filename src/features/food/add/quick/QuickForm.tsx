'use client'
import { type ReactElement, useState } from 'react'
import { entryCall, type NewEntry, type Where } from '@/components/food'
import { MacroFields } from '@/features/food/MacroFields'
import { Sheet, TextField } from '@/components/ui'
import { LETTERS } from '@/config/letters'
import { PhotoTile } from '@/features/food/photo/PhotoTile'
import { useLogTo } from '@/features/food/useLogTo'
import { useApp } from '@/page/app/useApp'
import { AverageMeal } from '@/features/food/add/list/AverageMeal'
import { NO_NUMBERS, quickEnergy, quickNutrients } from './quickEntry'

interface QuickFormProps {
  at: Where
  onClose: () => void
  firstName: string
}

// Numbers off a menu, or what this meal usually is, without looking for a food.
export function QuickForm({ at, onClose, firstName }: QuickFormProps): ReactElement {
  const { t, fmt, user } = useApp()
  const { label, isBusy, log } = useLogTo(at, onClose)
  const [name, setName] = useState(firstName)
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [typed, setTyped] = useState(NO_NUMBERS)
  const inKj = user.energyUnit === 'kj'
  const nutrients = quickNutrients(typed, inKj)
  const energy = quickEnergy(typed, inKj)
  const called = name.trim() || t('food.quickEntry')

  async function add(what: Pick<NewEntry, 'custom' | 'snapshot'>, about = called): Promise<void> {
    const whole = { amount: 1, unit: 'serving', sourceKind: 'custom', estimated: true } as const
    await log([entryCall({ date: at.date, mealSlot: at.meal, ...whole, ...what })], about)
  }

  const average = (
    <AverageMeal
      at={at}
      isBusy={isBusy}
      onAdd={(snapshot) => void add({ snapshot: { ...snapshot, imageUrl } }, snapshot.name)}
    />
  )
  return (
    <Sheet open onClose={onClose} title={t('food.quickEntry')} action={average}>
      <div className="fform">
        <div className="fnamed">
          <PhotoTile value={imageUrl} onChange={setImageUrl} />
          <TextField label={t('food.name')} value={name} maxLength={LETTERS.foodName} onChange={setName} />
        </div>
        <div className="fquick">
          <MacroFields
            autoFocus
            values={typed}
            onChange={(code, value) => setTyped((numbers) => ({ ...numbers, [code]: value }))}
            energyHint={energy === null ? null : `~${fmt.energyNum(energy)}`}
          />
        </div>
        <div className="sheet-foot">
          <button
            type="button"
            className="btn primary"
            disabled={isBusy || !Object.keys(nutrients).length}
            onClick={() => void add({ custom: { name: called, nutrients, imageUrl } })}
          >
            {label}
          </button>
        </div>
      </div>
    </Sheet>
  )
}
