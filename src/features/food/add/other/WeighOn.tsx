import type { ReactElement } from 'react'
import { useWeights } from '@/components/body/useWeights'
import { weightBefore } from '@/components/body/weightBefore'
import { WeighSheet } from '@/components/body/WeighSheet'

interface WeighOnProps {
  day: string
  onClose: () => void
  onSaved: (day: string) => void
}

// Begins at what the scale said the last time.
export function WeighOn({ day, ...on }: WeighOnProps): ReactElement {
  return <WeighSheet lastKg={weightBefore(useWeights().items, day)} day={day} {...on} />
}
