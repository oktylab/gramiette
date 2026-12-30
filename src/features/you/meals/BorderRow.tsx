import type { ReactElement } from 'react'
import { Row, TimePill } from '@/components/ui'
import { clockOf } from '@/domain/clock'
import { useApp } from '@/page/app/useApp'
import { limitsOf, type MealBand, minuteWithin, withBorder } from './mealBand'

interface BorderRowProps {
  border: number
  label: string
  bands: MealBand[]
  onBands: (bands: MealBand[]) => void
}

export function BorderRow({ border, label, bands, onBands }: BorderRowProps): ReactElement {
  const { user } = useApp()
  const limits = limitsOf(bands, border, user.settings.dayStartHour * 60)
  return (
    <Row title={label}>
      <TimePill
        value={clockOf(bands[border]?.at ?? 0)}
        label={label}
        between={limits}
        onChange={(time) => onBands(withBorder(bands, border, minuteWithin(time, limits)))}
      />
    </Row>
  )
}
