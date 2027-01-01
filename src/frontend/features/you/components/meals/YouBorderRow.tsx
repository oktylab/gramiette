import type { ReactElement } from 'react'
import { UiRow, UiTimePill } from '@/frontend/components/ui'
import { clockOf } from '@/shared/utils/clock'
import { useApp } from '@/frontend/hooks/app/useApp'
import { limitsOf, type YouMealBand, minuteWithin, withBorder } from '@/frontend/features/you/utils/meals/youMealBand'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouBorderRowProps {
  border: number
  label: string
  bands: YouMealBand[]
  onBands: (bands: YouMealBand[]) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouBorderRow({ border, label, bands, onBands }: YouBorderRowProps): ReactElement {
  const { user } = useApp()
  const limits = limitsOf(bands, border, user.settings.dayStartHour * 60)
  return (
    <UiRow look="field" title={label}>
      <UiTimePill
        value={clockOf(bands[border]?.at ?? 0)}
        label={label}
        between={limits}
        onChange={(time) => onBands(withBorder(bands, border, minuteWithin(time, limits)))}
      />
    </UiRow>
  )
}
