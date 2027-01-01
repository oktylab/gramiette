import { type ReactElement, useState } from 'react'
import { foodIcons } from '@/shared/calculations/foods/FoodIcons'
import { LETTERS } from '@/shared/config/foods/limits'
import type { FoodIcon } from '@/shared/enums/foodIcons'
import { MACRO_CODES } from '@/shared/enums/nutrients'
import { FoodAmountRow } from '@/frontend/components/foods/editor/FoodAmountRow'
import { FoodNamed } from '@/frontend/components/foods/picture/FoodNamed'
import { FoodFormBody } from '@/frontend/components/foods/sheet/FoodFormBody'
import { UiLater, UiSection, UiSheet, UiSheetFoot, UiTextField } from '@/frontend/components/ui'
import { NUTRIENT_MACRO_COLOR } from '@/frontend/config/nutrients/nutrient'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useFoodLog } from '@/frontend/hooks/foods/log/useFoodLog'
import { entryCall } from '@/frontend/services/foods/foodLogFood'
import type { FoodNewEntry, FoodWhere } from '@/frontend/utils/foods/foodEntry'
import { quickEnergy, type AddQuickNumbers, quickNutrients } from '@/frontend/features/add/utils/addQuickEntry'
import { AddAverageButton } from './AddAverageButton'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface AddQuickSheetProps {
  at: FoodWhere
  onClose: () => void
  firstName: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function AddQuickSheet({ at, onClose, firstName }: AddQuickSheetProps): ReactElement {
  const { t, fmt, user } = useApp()
  const { label, isBusy, log } = useFoodLog(at, onClose)
  const [name, setName] = useState(firstName)
  const [picture, setPicture] = useState<{ imageUrl: string | null; icon: FoodIcon | null }>({
    imageUrl: null,
    icon: null,
  })
  const [typed, setTyped] = useState<AddQuickNumbers>({ energy: null, protein: null, carbohydrate: null, fat: null })
  const inKj = user.energyUnit === 'kj'
  const nutrients = quickNutrients(typed, inKj)
  const energy = quickEnergy(typed, inKj)
  const called = name.trim() || t('food.quickEntry')

  async function add(what: Pick<FoodNewEntry, 'custom' | 'snapshot'>, about = called): Promise<void> {
    const whole = { amount: 1, unit: 'serving', sourceKind: 'custom', estimated: true } as const
    await log([entryCall({ date: at.date, mealSlot: at.meal, ...whole, ...what })], about, {
      icon: picture.icon ?? foodIcons.of(about),
      photo: picture.imageUrl,
    })
  }

  const average = (
    <UiLater>
      <AddAverageButton
        at={at}
        isBusy={isBusy}
        onAdd={(snapshot) => void add({ snapshot: { ...snapshot, ...picture } }, snapshot.name)}
      />
    </UiLater>
  )
  return (
    <UiSheet isOpen onClose={onClose} title={t('food.quickEntry')} action={average}>
      <FoodFormBody>
        <FoodNamed
          icon={picture.icon}
          usual={foodIcons.of(name)}
          photo={picture.imageUrl}
          onIcon={(icon) => setPicture({ icon, imageUrl: null })}
          onPhoto={(imageUrl) => setPicture({ ...picture, imageUrl })}
        >
          <UiTextField label={t('food.name')} value={name} maxLength={LETTERS.foodName} onChange={setName} />
        </FoodNamed>
        <UiSection look="table">
          {(['energy', ...MACRO_CODES] as const).map((code) => (
            <FoodAmountRow
              key={code}
              hasFocus={code === 'energy'}
              label={t(`nutrient.${code}`)}
              color={code === 'energy' ? undefined : NUTRIENT_MACRO_COLOR[code]}
              unit={code === 'energy' ? fmt.energyUnit : 'g'}
              placeholder={code === 'energy' && energy !== null ? `~${fmt.energyNum(energy)}` : undefined}
              value={typed[code]}
              onChange={(value) => setTyped((numbers) => ({ ...numbers, [code]: value }))}
            />
          ))}
        </UiSection>
        <UiSheetFoot
          label={label}
          isOff={isBusy || !Object.keys(nutrients).length}
          onGo={() => add({ custom: { name: called, nutrients, ...picture } })}
        />
      </FoodFormBody>
    </UiSheet>
  )
}
