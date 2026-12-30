'use client'
import { useEffect, useRef } from 'react'
import { whereabouts } from '@/page/recording/Whereabouts'
import { onQuiet } from '@/page/wait/fade'
import { useMapLooks } from './useMapLooks'
import { viewAhead } from './viewAhead'

const AFTER_MS = 2000

const REST_MS = 900

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
      const { heldMap } = await import('@/map/HeldMap')
      unwatch ??= heldMap.watchApp()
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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function onCalm(work: () => void): () => void {
  let touched = 0
  let stopQuiet: (() => void) | undefined
  const over = new AbortController()
  const options = { capture: true, passive: true, signal: over.signal }
  const note = (): void => void (touched = performance.now())
  for (const name of ['pointerdown', 'pointermove', 'pointerup', 'scroll'] as const)
    window.addEventListener(name, note, options)
  function look(): void {
    const left = touched + REST_MS - performance.now()
    if (touched && left > 0) return void (next = setTimeout(look, left))
    over.abort()
    work()
  }
  let next = setTimeout(() => (stopQuiet = onQuiet(look)), AFTER_MS)
  return () => {
    clearTimeout(next)
    stopQuiet?.()
    over.abort()
  }
}
