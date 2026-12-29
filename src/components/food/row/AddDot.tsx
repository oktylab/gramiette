import { type ReactElement, useEffect, useRef, useState } from 'react'
import { Icon } from '@/components/ui'
import { DONE_MS } from './AddDot.const'

export type Add = () => void | boolean | Promise<boolean | void>

// The plus turns into a check as the finger lifts, not once it is saved; it turns back when that fails.
export function AddDot({ onAdd, label }: { onAdd: Add; label: string }): ReactElement {
  const [isDone, setIsDone] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  const isBusy = useRef(false)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  async function press(): Promise<void> {
    if (isBusy.current) return
    isBusy.current = true
    window.clearTimeout(timer.current)
    setIsDone(true)
    const isAdded = await onAdd()
    isBusy.current = false
    if (isAdded === false) setIsDone(false)
    else timer.current = window.setTimeout(() => setIsDone(false), DONE_MS)
  }

  return (
    <button
      type="button"
      className={isDone ? 'frow-add done' : 'frow-add'}
      aria-label={label}
      onClick={() => void press()}
    >
      <span>
        <Icon name={isDone ? 'check' : 'plus'} />
      </span>
    </button>
  )
}
