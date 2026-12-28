'use client'
import { type ReactElement, useState } from 'react'
import { Card, Info } from '@/components/ui'
import type { ReadyEnergy } from '@/contracts/energy'
import { addDays } from '@/domain/days'
import { useApp } from '@/page/app/useApp'
import { useStoredText } from '@/page/storage/useStoredText'
import { PauseSheet } from './PauseSheet'

// "Not now" holds this many days.
const LATER = 28

interface PauseProps {
  energy: ReadyEnergy
  onStart: (days: number) => Promise<boolean>
}

// After many weeks below the burn, a week or two at it: offered, not pushed.
export function Pause({ energy, onStart }: PauseProps): ReactElement | null {
  const { t } = useApp()
  const [later, setLater] = useStoredText('app-pause-later')
  const [isOpen, setOpen] = useState(false)
  const { today, advice, burn } = energy
  if (energy.break || !advice.notes.includes('longDiet') || (later ?? '') > today) return null
  const info = (
    <Info title={t('progress.pause')} wiki="diet-breaks-and-fasting" more={t('wiki.readMore')}>
      {t('progress.pause.info')}
    </Info>
  )
  return (
    <Card title={t('progress.pause')} info={info}>
      <div className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(min(100%,8.2rem),1fr))] gap-2">
        <button type="button" className="btn" onClick={() => setOpen(true)}>
          {t('progress.pause.plan')}
        </button>
        <button type="button" className="btn plain dim" onClick={() => setLater(addDays(today, LATER))}>
          {t('progress.pause.later')}
        </button>
      </div>
      {isOpen && <PauseSheet today={today} kcal={burn.maintenance} onStart={onStart} onClose={() => setOpen(false)} />}
    </Card>
  )
}
