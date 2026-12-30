import { useState } from 'react'
import { type Chosen, ofPart } from './chosen'
import { partAt } from './partAt'
import type { SavedWay } from './useParts'

export interface Steps {
  /** something is put right: a stretch, or first the choice of one */
  isOpen: boolean
  /** the steps `close` takes until nothing is open */
  depth: number
  chosen: Chosen | null
  open: () => void
  /** one step out: from a point to its stretch, from there to all of them, and from there to the activity */
  close: () => void
  /** back to the activity */
  done: () => void
}

// How far somebody went in: all that happened, one stretch of it, one point of that.
export function useSteps(way: SavedWay | null): Steps & { choose: (chosen: Chosen | null) => void } {
  const [isOpen, setOpen] = useState(false)
  const [chosen, setChosen] = useState<Chosen | null>(null)
  const isPoint = !!chosen && chosen.point !== null

  function choose(next: Chosen | null): void {
    setChosen(next)
    setOpen(isOpen || !!next)
  }
  function close(): void {
    if (!chosen) return setOpen(false)
    const { stretch } = chosen
    const part = isPoint && way && partAt(way.parts, stretch)
    // the whole stretch comes into view again, with its ends where they were pulled to
    setChosen(part ? { ...ofPart(way, part), stretch } : null)
  }
  function done(): void {
    setChosen(null)
    setOpen(false)
  }
  const depth = [isOpen, !!chosen, isPoint].filter(Boolean).length
  return { isOpen, depth, chosen, choose, open: () => setOpen(true), close, done }
}
