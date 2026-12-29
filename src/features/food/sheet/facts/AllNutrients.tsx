'use client'
import type { ReactElement } from 'react'
import { Fold } from '@/components/ui'
import { nutrients as nutrientCalls } from '@/contracts/nutrients'
import { targets } from '@/contracts/targets'
import { CORE_CODES, NUTRIENT_CODES, type NutrientFlags, type NutrientMap } from '@/domain/nutrients'
import { useAnswer } from '@/page/api/useAnswer'
import { useApp } from '@/page/app/useApp'
import { dayGoal } from '@/features/food/sheet/amount/dayGoal'
import { displayOrder } from './displayOrder'
import { NutrientLine } from './NutrientLine'

interface AllNutrientsProps {
  nutrients: NutrientMap
  flags?: NutrientFlags
  date: string
}

// Every nutrient of the amount, with its share of the day. The main ones say so when the source does not give them.
export function AllNutrients({ nutrients, flags, date }: AllNutrientsProps): ReactElement {
  const { t } = useApp()
  const day = {
    targets: useAnswer(targets.get, { query: { date } }).data?.current,
    needs: useAnswer(nutrientCalls.needs, { query: { date } }).data?.needs,
  }
  const codes = NUTRIENT_CODES.filter(
    (code) => code !== 'water' && (nutrients[code] !== undefined || CORE_CODES.includes(code)),
  )
  return (
    <Fold title={t('food.nutrients')}>
      <dl className="fnuts">
        {displayOrder(codes).map((code) => (
          <NutrientLine key={code} code={code} value={nutrients[code]} flag={flags?.[code]} goal={dayGoal(code, day)} />
        ))}
      </dl>
    </Fold>
  )
}
