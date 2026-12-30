'use client'
import { useEffect, useRef } from 'react'
import { useMapLooks } from '@/features/activity/map/view/useMapLooks'
import { whereabouts } from '@/page/recording/Whereabouts'
import { onCalm } from './onCalm'
import { viewAhead } from './viewAhead'

// Makes the map before somebody opens it, so that a tap on its page finds it there. Also again, when the app was away for so
// long that it was given back.
export function MapAhead(): null {
  const looks = useMapLooks(false)
  const latest = useRef(looks)
  useEffect(() => {
    latest.current = looks
  })
  useEffect(() => {
    let stop: (() => void) | undefined
    let unwatch: (() => void) | undefined
    const make = async (): Promise<void> => {
      const { heldMap } = await import('@/features/activity/map/HeldMap')
      unwatch ??= heldMap.watchApp()
      // without a place there is no map yet
      if (whereabouts.now().place) heldMap.makeAhead(viewAhead(latest.current, window.innerHeight))
    }
    const begin = (): void => {
      stop?.()
      stop = document.hidden ? undefined : onCalm(() => void make())
    }
    begin()
    document.addEventListener('visibilitychange', begin)
    return () => {
      stop?.()
      unwatch?.()
      document.removeEventListener('visibilitychange', begin)
    }
  }, [])
  return null
}
