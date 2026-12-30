'use client'
import { type ReactElement, useState } from 'react'
import { entryCall, type NewEntry, type Where } from '@/components/food'
import { Later, Sheet, TextField, WriteTable } from '@/components/ui'
import { LETTERS } from '@/config/letters'
import { AmountRow } from '@/features/food/contribute/fields/AmountRow'
import { PictureTile } from '@/features/food/picture/PictureTile'
import { useLogTo } from '@/features/food/useLogTo'
import { useApp } from '@/page/app/useApp'
import { AverageMeal } from '@/features/food/add/list/AverageMeal'
import type { FoodIcon } from '@/domain/foodIcons'
import { foodIcon } from '@/rules/foods/foodIcon'
import { FIELDS } from './QuickForm.const'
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
  const [picture, setPicture] = useState<{ imageUrl: string | null; icon: FoodIcon | null }>({
    imageUrl: null,
    icon: null,
  })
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
    <Later>
      <AverageMeal
        at={at}
        isBusy={isBusy}
        onAdd={(snapshot) => void add({ snapshot: { ...snapshot, ...picture } }, snapshot.name)}
      />
    </Later>
  )
  return (
    <Sheet open onClose={onClose} title={t('food.quickEntry')} action={average}>
      <div className="fform">
        <div className="fnamed">
          <PictureTile
            icon={picture.icon}
            usual={foodIcon(name)}
            photo={picture.imageUrl}
            onIcon={(icon) => setPicture({ icon, imageUrl: null })}
            onPhoto={(imageUrl) => setPicture({ ...picture, imageUrl })}
          />
          <TextField label={t('food.name')} value={name} maxLength={LETTERS.foodName} onChange={setName} />
        </div>
        <WriteTable>
          {FIELDS.map(({ code, color }) => (
            <AmountRow
              key={code}
              autoFocus={code === 'energy'}
              label={t(`nutrient.${code}`)}
              color={color}
              unit={code === 'energy' ? fmt.energyUnit : 'g'}
              placeholder={code === 'energy' && energy !== null ? `~${fmt.energyNum(energy)}` : undefined}
              value={typed[code] ?? null}
              onChange={(value) => setTyped((numbers) => ({ ...numbers, [code]: value }))}
            />
          ))}
        </WriteTable>
        <div className="sheet-foot">
          <button
            type="button"
            className="btn primary"
            disabled={isBusy || !Object.keys(nutrients).length}
            onClick={() => void add({ custom: { name: called, nutrients, ...picture } })}
          >
            {label}
          </button>
        </div>
      </div>
    </Sheet>
  )
}
