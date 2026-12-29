import type { ReactElement, ReactNode } from 'react'
import { FoodPic } from '@/components/food'
import type { FoodIcon } from '@/domain/foodIcons'

interface FoodLineProps {
  name: string
  /** nothing for a line that is no food */
  icon?: FoodIcon
  /** of the product, instead of the icon */
  pic?: string | null
  sub?: string
  /** a line of its own below, for what is missing */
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
