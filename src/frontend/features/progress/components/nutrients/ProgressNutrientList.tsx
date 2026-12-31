import type { ReactElement } from 'react'
import type { NutrientItem } from '@/shared/schemas/nutrients/nutrients'
import type { DriCode } from '@/shared/enums/nutrients'
import { ProgressNutrientRow } from './ProgressNutrientRow'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressNutrientListProps {
  items: NutrientItem[]
  isWide: boolean
  hasFoods?: boolean
  onPick: (code: DriCode) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressNutrientList({ items, isWide, hasFoods, onPick }: ProgressNutrientListProps): ReactElement {
  return (
    <>
      {items.map((item) => (
        <ProgressNutrientRow
          key={item.code}
          item={item}
          hasFoods={hasFoods}
          onPick={isWide ? () => onPick(item.code) : undefined}
        />
      ))}
    </>
  )
}
