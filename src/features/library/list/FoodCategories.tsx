'use client'
import type { ReactElement } from 'react'
import { categoryName } from '@/components/food/categoryName'
import { ErrorBox, Row } from '@/components/ui'
import { foods } from '@/contracts/foods'
import { useAnswer } from '@/page/api/useAnswer'
import { useApp } from '@/page/app/useApp'

export function FoodCategories({ onChoose }: { onChoose: (name: string) => void }): ReactElement | null {
  const { t, fmt } = useApp()
  const { data, error, reload } = useAnswer(foods.categories, {})
  if (!data) return error && <ErrorBox error={error} onRetry={() => void reload()} t={t} />
  return (
    <div className="sect-b">
      {data.items.map(({ name, count }) => (
        <Row
          key={name}
          title={<span className="clamp">{categoryName(t, name)}</span>}
          value={fmt.num(count, 0)}
          chevron
          onClick={() => onChoose(name)}
        />
      ))}
    </div>
  )
}
