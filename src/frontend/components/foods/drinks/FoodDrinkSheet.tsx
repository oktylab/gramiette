import type { ReactElement } from 'react'
import { UiSheet } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { FoodDrinkForm } from '@/frontend/components/foods/drinks/FoodDrinkForm'
import { FoodDrinkScanButton } from '@/frontend/components/foods/drinks/FoodDrinkScanButton'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodDrinkSheetProps {
  isOpen: boolean
  onClose: () => void
  date: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodDrinkSheet({ isOpen, onClose, date }: FoodDrinkSheetProps): ReactElement {
  const { t } = useApp()
  return (
    <UiSheet isOpen={isOpen} onClose={onClose} title={t('food.drink')} action={<FoodDrinkScanButton date={date} />}>
      <FoodDrinkForm date={date} onClose={onClose} />
    </UiSheet>
  )
}
