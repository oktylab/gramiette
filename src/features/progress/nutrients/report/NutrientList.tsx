import type { ReactElement } from 'react'
import type { NutrientItem } from '@/contracts/nutrients'
import type { DriCode } from '@/domain/nutrients'
import { NutrientRow } from './NutrientRow'

export interface NutrientListProps {
  items: NutrientItem[]
  isWide: boolean
  onPick: (code: DriCode) => void
}

export function NutrientList({ items, isWide, onPick }: NutrientListProps): ReactElement {
  return (
    <div className="nlist">
      {items.map((item) => (
        <NutrientRow key={item.code} item={item} onPick={isWide ? () => onPick(item.code) : undefined} />
      ))}
    </div>
  )
}
