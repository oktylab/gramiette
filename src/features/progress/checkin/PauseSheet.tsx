'use client'
import { type ReactElement, useState } from 'react'
import { Segmented, Sheet, SheetFoot } from '@/components/ui'
import { addDays } from '@/domain/days'
import { useApp } from '@/page/app/useApp'
import { round10 } from '@/rules/energy/propose'

const WEEKS = ['1', '2', '3', '4'] as const

interface PauseSheetProps {
  today: string
  /** what holds the weight */
  kcal: number
  onStart: (days: number) => Promise<boolean>
  onClose: () => void
}

export function PauseSheet({ today, kcal, onStart, onClose }: PauseSheetProps): ReactElement {
  const { t, fmt } = useApp()
  const [weeks, setWeeks] = useState<(typeof WEEKS)[number]>('1')
  const days = Number(weeks) * 7

  async function start(): Promise<void> {
    if (await onStart(days)) onClose()
  }

  return (
    <Sheet open onClose={onClose} title={t('progress.pause.title')}>
      <div className="lbl">{t('progress.weeks')}</div>
      <Segmented
        label={t('progress.weeks')}
        value={weeks}
        onChange={setWeeks}
        options={WEEKS.map((count) => ({ value: count, label: count }))}
      />
      <p className="muted mt-4">
        {t('progress.pause.plan.line', {
          kcal: fmt.energy(round10(kcal)),
          date: fmt.date(addDays(today, days - 1), { day: 'numeric', month: 'long' }),
        })}
      </p>
      <SheetFoot label={t('progress.pause.start')} onGo={start} />
    </Sheet>
  )
}
