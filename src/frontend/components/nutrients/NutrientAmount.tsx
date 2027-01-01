import type { ReactElement } from 'react'
import type { NutrientCode } from '@/shared/enums/nutrients'
import { type NutrientEaten, nutrientIsUnknown } from '@/frontend/utils/nutrients/nutrientIsUnknown'
import { NutrientLeastText } from './NutrientLeastText'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface NutrientAmountProps {
  eaten: NutrientEaten
  code: NutrientCode
  show: (value: number) => string
  within?: (text: string) => string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function NutrientAmount({ eaten, code, show, within }: NutrientAmountProps): ReactElement {
  const isLeast = eaten.flags[code] === 'partial'
  return (
    <NutrientLeastText
      text={nutrientIsUnknown(eaten, code) ? '?' : show(eaten.totals[code] ?? 0)}
      isLeast={isLeast && !nutrientIsUnknown(eaten, code)}
      {...(within && { within })}
    />
  )
}
