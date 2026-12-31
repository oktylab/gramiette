import type { ReactElement } from 'react'
import type { NutrientCode } from '@/shared/enums/nutrients'
import type { FoodCheck } from '@/shared/schemas/foods/foodUpdates'
import { UiSheet, UiSheetFoot, UiButton, UiPanel } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { FoodNutrientFact } from './FoodNutrientFact'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodChangesSheetProps {
  changes: FoodCheck['changes'] | null
  isBusy: boolean
  onPick: () => void
  onClose: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodChangesSheet({ changes, isBusy, onPick, onClose }: FoodChangesSheetProps): ReactElement {
  const { t, fmt } = useApp()
  const text = (code: NutrientCode, value: number | null): string => (value === null ? '?' : fmt.nutrient(code, value))
  return (
    <UiSheet isOpen={!!changes} onClose={onClose} title={t('food.newValues')}>
      <UiPanel as={<dl className="px-bleed pb-10" />}>
        {changes?.map(({ code, before, after }) => (
          <FoodNutrientFact key={code} code={code}>
            <dd className="flex-none text-end text-label-2 tabular-nums">{text(code, before)}</dd>
            <dd className="w-[5.5em] flex-none text-end tabular-nums">{text(code, after)}</dd>
          </FoodNutrientFact>
        ))}
      </UiPanel>
      <UiSheetFoot label={t('food.note.use')} isOff={isBusy} onGo={onPick}>
        <UiButton onClick={onClose}>{t('food.keepOld')}</UiButton>
      </UiSheetFoot>
    </UiSheet>
  )
}
