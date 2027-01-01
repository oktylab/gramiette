import { useSuspenseQuery } from '@tanstack/react-query'
import { type ReactElement, useState } from 'react'
import { UiFold, UiRow } from '@/frontend/components/ui'
import type { CheckIn } from '@/shared/schemas/energy/checkIns'
import { useApp } from '@/frontend/hooks/app/useApp'
import { YouPastCheckinSheet } from './YouPastCheckinSheet'
import { decidedText, pastTitle } from '@/frontend/features/you/utils/plan/youPastTitle'
import { energyQueries } from '@/frontend/queries/energyQueries'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouPastCheckinsProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouPastCheckins(_props: YouPastCheckinsProps): ReactElement | null {
  const { t, fmt } = useApp()
  const { items: history } = useSuspenseQuery(energyQueries.checkIns()).data
  const [open, setOpen] = useState<CheckIn | null>(null)
  if (!history.length) return null
  return (
    <UiFold title={t('progress.past')} value={history.length}>
      {history.map((checkIn) => (
        <UiRow
          key={checkIn.id}
          title={pastTitle(checkIn, t)}
          subtitle={fmt.date(checkIn.date, { day: 'numeric', month: 'short', year: 'numeric' })}
          value={decidedText(checkIn, fmt)}
          hasChevron
          onClick={() => setOpen(checkIn)}
        />
      ))}
      {open && <YouPastCheckinSheet checkIn={open} onClose={() => setOpen(null)} />}
    </UiFold>
  )
}
