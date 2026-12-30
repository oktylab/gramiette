import type { ReactElement } from 'react'
import { Fold } from '@/components/ui'
import { NutrientList, type NutrientListProps } from './NutrientList'

interface FoldedNutrientsProps extends NutrientListProps {
  title: string
  isOpen?: boolean
}

export function FoldedNutrients({ title, isOpen = false, ...list }: FoldedNutrientsProps): ReactElement | null {
  const { length } = list.items
  if (!length) return null
  return (
    <Fold title={title} value={length} open={isOpen}>
      <NutrientList {...list} />
    </Fold>
  )
}
