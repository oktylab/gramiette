'use client'
import { type ReactElement, useState } from 'react'
import { Fold, Row } from '@/components/ui'
import { type CheckIn, checkIns } from '@/contracts/checkIns'
import { useAnswer } from '@/page/api/useAnswer'
import { useApp } from '@/page/app/useApp'
import { PastCheckinSheet } from './PastCheckinSheet'
import { decidedText, pastTitle } from './pastWords'

export function PastCheckins(): ReactElement | null {
  const { t, fmt } = useApp()
  const { data } = useAnswer(checkIns.list, {})
  const [open, setOpen] = useState<CheckIn | null>(null)
  if (!data?.history.length) return null
  return (
    <Fold title={t('progress.past')} value={data.history.length}>
      {data.history.map((checkIn) => (
        <Row
          key={checkIn.id}
          title={pastTitle(checkIn, t)}
          subtitle={fmt.date(checkIn.date, { day: 'numeric', month: 'short', year: 'numeric' })}
          value={decidedText(checkIn, fmt)}
          chevron
          onClick={() => setOpen(checkIn)}
        />
      ))}
      {open && <PastCheckinSheet checkIn={open} onClose={() => setOpen(null)} />}
    </Fold>
  )
}
