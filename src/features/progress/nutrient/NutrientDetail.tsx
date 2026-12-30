'use client'
import type { ReactElement } from 'react'
import type { DriCode } from '@/domain/nutrients'
import { useNutrients } from '@/features/progress/nutrients/useNutrients'
import { useRange } from '@/features/progress/range/useRange'
import { AverageCard } from './AverageCard'
import { NutrientFacts } from './NutrientFacts'
import { NutrientFoods } from './NutrientFoods'

interface NutrientDetailProps {
  code: DriCode
  columns?: boolean
  name?: string
}

export function NutrientDetail({ code, columns, name }: NutrientDetailProps): ReactElement {
  const { finished } = useRange()
  const item = useNutrients(finished).items.find((one) => one.code === code)
  return (
    <div className={columns ? 'cols even' : 'grid min-w-0 grid-cols-1 gap-7'}>
      <div className={columns ? 'col' : 'grid min-w-0 grid-cols-1 gap-4'}>
        {item && <AverageCard code={code} item={item} name={name} />}
        <NutrientFacts code={code} item={item} />
      </div>
      <div className={'grid min-w-0 grid-cols-1 gap-7 empty:hidden' + (columns ? ' under' : '')}>
        {item && !item.limit && <NutrientFoods code={code} />}
      </div>
    </div>
  )
}
