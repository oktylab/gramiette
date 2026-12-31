import type { ReactElement, ReactNode } from 'react'
import type { FoodIcon } from '@/shared/enums/foodIcons'
import { UiSwipeRow } from '@/frontend/components/ui'
import { UI_LINE_LOOKS } from '@/frontend/config/ui/uiRows'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { FoodEnergy, FoodRowActs } from '@/frontend/schemas/foods/foodRow'
import type { UiSwipe } from '@/frontend/utils/ui/uiParts'
import { FoodAddButton } from './FoodAddButton'
import { FoodRowContent } from './FoodRowContent'
import { FoodRowFrame } from './FoodRowFrame'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodRowProps extends FoodRowActs {
  name: string
  icon: FoodIcon
  pic?: string | null | undefined
  sub?: ReactNode
  energy?: FoodEnergy
  swipe?: UiSwipe | undefined
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodRow({ onAdd, isIn, swipe, onOpen, ...shown }: FoodRowProps): ReactElement {
  const { t } = useApp()
  const row = (
    <FoodRowFrame
      onOpen={onOpen}
      end={onAdd && <FoodAddButton onAdd={onAdd} label={t('food.add', { name: shown.name })} isIn={isIn} />}
    >
      <FoodRowContent {...shown} />
    </FoodRowFrame>
  )
  if (!onAdd && !swipe) return row
  return (
    <UiSwipeRow
      as={<div className={UI_LINE_LOOKS.picture} />}
      start={onAdd && { icon: 'plus', label: t('food.log'), run: () => void onAdd() }}
      end={swipe}
    >
      {row}
    </UiSwipeRow>
  )
}
