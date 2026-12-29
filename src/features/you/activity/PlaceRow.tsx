'use client'
import { type ReactElement, useEffect, useState } from 'react'
import { Item } from '@/components/settings/Item'
import { Row } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import type { Allowed } from '@/page/recording/places'
import { recorder } from '@/page/recording/Recorder'

// Whether routes can be drawn. The phone asks only once, so a refusal is taken back in its settings.
export function PlaceRow(): ReactElement {
  const { t } = useApp()
  const [allowed, setAllowed] = useState<Allowed | null>(null)

  useEffect(() => {
    const read = (): void => void recorder.places.allowed().then(setAllowed, () => setAllowed('no'))
    read()
    // back from the settings of the phone
    document.addEventListener('visibilitychange', read)
    return () => document.removeEventListener('visibilitychange', read)
  }, [])

  async function change(): Promise<void> {
    if (allowed === 'unasked') setAllowed((await recorder.places.ask()) ? 'yes' : 'no')
    else await recorder.places.openSettings()
  }
  return (
    <Item id="place">
      <Row
        title={t('act.place')}
        value={allowed && t(allowed === 'yes' ? 'you.activity.place.on' : 'you.activity.place.off')}
        onClick={() => void change()}
      />
    </Item>
  )
}
