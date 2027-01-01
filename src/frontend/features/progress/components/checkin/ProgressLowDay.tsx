import { useMutation } from '@tanstack/react-query'
import type { ReactElement } from 'react'
import { UiButton, UiRowFrame, UiRowText } from '@/frontend/components/ui'
import type { ReadyEnergy } from '@/shared/schemas/energy/energy'
import { useApp } from '@/frontend/hooks/app/useApp'
import { formatCap } from '@/frontend/utils/format/formatCap'
import { diaryMutations } from '@/frontend/queries/diaryMutations'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressLowDayProps {
  day: ReadyEnergy['lowDays'][number]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressLowDay({ day: { date, kcal } }: ProgressLowDayProps): ReactElement {
  const { t, fmt } = useApp()
  const { mutate: mark } = useMutation(diaryMutations.changeDay(date))
  const name = formatCap(fmt.date(date, { weekday: 'short', day: 'numeric', month: 'short' }))
  return (
    <UiRowFrame>
      <UiRowText title={name} subtitle={<span className="tabular-nums">{fmt.energy(kcal)}</span>} />
      {(
        [
          { word: 'common.yes', status: 'complete' },
          { word: 'common.no', status: 'partial' },
        ] as const
      ).map(({ word, status }) => (
        <UiButton key={status} size="small" label={`${name}, ${t(word)}`} onClick={() => mark({ status })}>
          {t(word)}
        </UiButton>
      ))}
    </UiRowFrame>
  )
}
