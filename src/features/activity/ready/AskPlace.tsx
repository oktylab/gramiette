'use client'
import type { ReactElement } from 'react'
import { Sheet, SheetFoot } from '@/components/ui'
import { useSave } from '@/page/api/useSave'
import { useApp } from '@/page/app/useApp'
import { recorder } from '@/page/recording/Recorder'

interface AskPlaceProps {
  open: boolean
  onClose: () => void
  /** whatever the answer was: without a place the time is counted */
  onAnswer: () => void
}

// Before the phone asks for the location: what for, and that it stays here.
export function AskPlace({ open, onClose, onAnswer }: AskPlaceProps): ReactElement {
  const { t } = useApp()
  const { saving, save } = useSave()
  const allow = (): Promise<void> =>
    save(async () => {
      await recorder.places.ask()
      onAnswer()
    })
  return (
    <Sheet open={open} onClose={onClose} title={t('act.place')}>
      <p className="act-ask">{t('act.place.info')}</p>
      <SheetFoot label={t('act.place.yes')} isOff={saving} onGo={allow}>
        <button type="button" className="btn" disabled={saving} onClick={onAnswer}>
          {t('act.place.no')}
        </button>
      </SheetFoot>
    </Sheet>
  )
}
