import { type ReactElement, useState } from 'react'
import type { Food } from '@/shared/schemas/foods/foods'
import { UiSheet, UiButton } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { FoodStartedEditor } from './FoodStartedEditor'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodSoldButtonProps {
  foodId: string
  onMade: (food: Food) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodSoldButton({ foodId, onMade }: FoodSoldButtonProps): ReactElement {
  const { t } = useApp()
  const [isOpen, setIsOpen] = useState(false)
  return (
    <>
      <UiButton size="small" onClick={() => setIsOpen(true)}>
        {t('food.weigh.type')}
      </UiButton>
      <UiSheet isOpen={isOpen} onClose={() => setIsOpen(false)} title={t('food.create')} size="full">
        <FoodStartedEditor
          id={foodId}
          isSold
          onMade={(food) => {
            setIsOpen(false)
            onMade(food)
          }}
        />
      </UiSheet>
    </>
  )
}
