import type { ReactElement } from 'react'
import type { FoodIcon } from '@/shared/enums/foodIcons'
import { FoodPic } from '@/frontend/components/foods/picture/FoodPic'
import { FoodSign } from '@/frontend/components/foods/picture/FoodSign'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodDrinkButtonProps {
  icon: FoodIcon | 'bolt' | 'barcode'
  name: string
  onClick: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodDrinkButton({ icon, name, onClick }: FoodDrinkButtonProps): ReactElement {
  return (
    <button
      type="button"
      className="grid min-w-0 content-start justify-items-center gap-8 text-center text-14/1.25"
      onClick={onClick}
    >
      {icon === 'bolt' || icon === 'barcode' ? (
        <FoodSign icon={icon} look="big" />
      ) : (
        <FoodPic look="big" src={null} icon={icon} />
      )}
      <span>{name}</span>
    </button>
  )
}
