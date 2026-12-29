import { useEffect, useState } from 'react'
import type { Allowed } from './places'
import { recorder } from './Recorder'

interface PlaceAllowed {
  /** null until it is known */
  allowed: Allowed | null
  /** asks, or opens the settings of the phone, which asks only once */
  change: () => void
}

export function usePlaceAllowed(): PlaceAllowed {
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
  return { allowed, change: () => void change() }
}
