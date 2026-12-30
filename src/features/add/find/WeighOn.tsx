import type { ReactElement } from 'react'
import { useWeights } from '@/components/body/useWeights'
import { WeighSheet } from '@/components/body/WeighSheet'
import { weightBefore } from '@/components/body/weightBefore'

interface WeighOnProps {
  day: string
  onClose: () => void
  onSaved: (day: string) => void
}

export function WeighOn({ day, ...on }: WeighOnProps): ReactElement {
  return <WeighSheet lastKg={weightBefore(useWeights().items, day)} day={day} {...on} />
}
