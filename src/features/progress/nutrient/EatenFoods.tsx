'use client'
import type { ReactElement } from 'react'
import { Row, Section } from '@/components/ui'
import type { NutrientSources } from '@/contracts/nutrients'
import { nutrientAmount } from '@/features/progress/amounts/amountColumns'
import { useApp } from '@/page/app/useApp'
import { FEW } from './doubtText'

interface EatenFoodsProps {
  foods: NutrientSources['mine']
  unit: string
  onOpen: (foodId: string) => void
}

export function EatenFoods({ foods, unit, onOpen }: EatenFoodsProps): ReactElement {
  const { t, fmt } = useApp()
  return (
    <Section title={t('progress.nutr.mine')}>
      {foods.slice(0, FEW).map(({ foodId, name, times, perPortion }) => (
        <Row
          key={foodId ?? name}
          title={<span className="clamp">{name}</span>}
          subtitle={t(times === 1 ? 'progress.nutr.portion.one' : 'progress.nutr.portion', { n: times })}
          value={nutrientAmount(perPortion, unit, fmt)}
          chevron={!!foodId}
          onClick={foodId ? () => onOpen(foodId) : undefined}
        />
      ))}
    </Section>
  )
}
