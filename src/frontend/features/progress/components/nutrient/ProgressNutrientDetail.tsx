import type { ReactElement } from 'react'
import type { DriCode } from '@/shared/enums/nutrients'
import { UiColumn, UiColumns } from '@/frontend/components/ui'
import { useProgressNutrients } from '@/frontend/features/progress/hooks/useProgressNutrients'
import { useProgressRange } from '@/frontend/features/progress/hooks/useProgressRange'
import { ProgressAverageCard } from './ProgressAverageCard'
import { ProgressNutrientFacts } from './ProgressNutrientFacts'
import { ProgressNutrientFoods } from './ProgressNutrientFoods'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressNutrientDetailProps {
  code: DriCode
  hasColumns?: boolean
  name?: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressNutrientDetail({ code, hasColumns, name }: ProgressNutrientDetailProps): ReactElement {
  const { finished } = useProgressRange()
  const item = useProgressNutrients(finished).items.find((one) => one.code === code)
  const about = (
    <>
      {item && <ProgressAverageCard code={code} item={item} name={name} />}
      <ProgressNutrientFacts code={code} item={item} />
    </>
  )
  const foods = item && !item.limit && <ProgressNutrientFoods code={code} />
  if (hasColumns) {
    return (
      <UiColumns look="even">
        <UiColumn>{about}</UiColumn>
        <div className="mt-4 grid min-w-0 grid-cols-1 gap-28 empty:hidden wide:mt-0">{foods}</div>
      </UiColumns>
    )
  }
  return (
    <div className="grid min-w-0 grid-cols-1 gap-28">
      <div className="grid min-w-0 grid-cols-1 gap-16">{about}</div>
      <div className="grid min-w-0 grid-cols-1 gap-28 empty:hidden">{foods}</div>
    </div>
  )
}
