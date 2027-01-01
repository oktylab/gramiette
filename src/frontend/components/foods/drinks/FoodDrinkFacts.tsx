import type { ReactElement } from 'react'
import type { FoodDrinkKind } from '@/frontend/config/foods/foodDrinks'
import { useApp } from '@/frontend/hooks/app/useApp'
import { factsOf } from '@/frontend/utils/foods/foodDrinkFacts'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodDrinkFactsProps {
  kind: FoodDrinkKind
  ml: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodDrinkFacts({ kind, ml }: FoodDrinkFactsProps): ReactElement {
  const { t, fmt } = useApp()
  const units = { sugars: 'g', caffeine: 'mg', alcohol: 'g' }
  const facts = factsOf(kind, ml).map(({ code, value }) => {
    if (code === 'energy') return fmt.energy(value)
    const amount = `${fmt.amount(value)}\u00a0${units[code]}`
    return `${t(`nutrient.${code}`).toLowerCase()} ${amount}`
  })
  return <p className="min-h-[1.5em] text-center text-label-2">{facts.length > 0 && `~${facts.join(', ')}`}</p>
}
