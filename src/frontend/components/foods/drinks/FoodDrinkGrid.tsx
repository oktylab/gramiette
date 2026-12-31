import type { ReactElement } from 'react'
import { type FoodDrinkKind, FOOD_DRINKS } from '@/frontend/config/foods/foodDrinks'
import { useApp } from '@/frontend/hooks/app/useApp'
import { FoodDrinkButton } from './FoodDrinkButton'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodDrinkGridProps {
  onPick: (kind: FoodDrinkKind) => void
  onScan: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodDrinkGrid({ onPick, onScan }: FoodDrinkGridProps): ReactElement {
  const { t } = useApp()
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(max(4.5rem,20%),1fr))] gap-x-6 gap-y-16">
      {FOOD_DRINKS.map((kind) => (
        <FoodDrinkButton
          key={kind.id}
          icon={kind.icon}
          name={t(`drinks.kind.${kind.id}`)}
          onClick={() => onPick(kind)}
        />
      ))}
      <FoodDrinkButton icon="barcode" name={t('food.scan')} onClick={onScan} />
    </div>
  )
}
