import type { ReactElement, ReactNode } from 'react'
import { FoodPic } from '@/components/food/picture/FoodPic'
import type { FoodIcon } from '@/domain/foodIcons'

interface FoodLineProps {
  name: string
  icon?: FoodIcon
  pic?: string | null
  sub?: string
  note?: string | null
  value: ReactNode
  onClick: () => void
}

export function FoodLine({ name, icon, pic = null, sub, note, value, onClick }: FoodLineProps): ReactElement {
  return (
    <button type="button" className="food-l" onClick={onClick}>
      {icon && <FoodPic key={pic} src={pic} icon={icon} />}
      <span className="min-w-0 flex-1">
        <span className="food-n">{name}</span>
        {sub && <span className="food-s">{sub}</span>}
        {note && <span className="food-s">{note}</span>}
      </span>
      {value !== null && <span className="num food-v">{value}</span>}
    </button>
  )
}
