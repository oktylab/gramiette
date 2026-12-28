'use client'
import { type ReactElement, useState } from 'react'
import { Row, Section, Segmented } from '@/components/ui'
import type { NutrientSources } from '@/contracts/nutrients'
import type { SourcePortion } from '@/domain/nutrients'
import { nutrientAmount } from '@/features/progress/nutrientAmount'
import { useApp } from '@/page/app/useApp'
import { foodName } from '@/page/format/foodName'

// How many foods a list shows at first.
export const FEW = 5

interface RichFoodsProps {
  foods: NutrientSources['catalogue']
  unit: string
  per: SourcePortion
  onPer: (per: SourcePortion) => void
  onOpen: (foodId: string) => void
}

export function RichFoods({ foods, unit, per, onPer, onOpen }: RichFoodsProps): ReactElement {
  const { t, fmt, user } = useApp()
  const [showsAll, setShowsAll] = useState(false)
  const choice = (
    <Segmented
      label={t('progress.nutr.rich')}
      value={per}
      onChange={onPer}
      options={[
        { value: '100g', label: '100 g' },
        { value: '100kcal', label: '100 kcal' },
      ]}
    />
  )
  return (
    <Section title={t('progress.nutr.rich')} action={choice}>
      {(showsAll ? foods : foods.slice(0, FEW)).map((food) => (
        <Row
          key={food.id}
          title={<span className="clamp">{foodName(food, user.locale)}</span>}
          value={nutrientAmount(
            per === '100kcal' && food.energy ? (food.amount / food.energy) * 100 : food.amount,
            unit,
            fmt,
          )}
          chevron
          onClick={() => onOpen(food.id)}
        />
      ))}
      {!showsAll && foods.length > FEW && <Row title={t('progress.showAll')} onClick={() => setShowsAll(true)} />}
    </Section>
  )
}
