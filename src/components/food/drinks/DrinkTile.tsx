import type { ReactElement } from 'react'
import { FoodPic } from '@/components/food/picture/FoodPic'
import { Icon } from '@/components/ui'
import type { FoodIcon } from '@/domain/foodIcons'

interface DrinkTileProps {
  icon: FoodIcon | 'bolt' | 'barcode'
  name: string
  onClick: () => void
}

export function DrinkTile({ icon, name, onClick }: DrinkTileProps): ReactElement {
  return (
    <button type="button" className="fdrink" onClick={onClick}>
      {icon === 'bolt' || icon === 'barcode' ? (
        <span className="fpic big">
          <Icon name={icon} className="solid" />
        </span>
      ) : (
        <FoodPic big src={null} icon={icon} />
      )}
      <span>{name}</span>
    </button>
  )
}
