import { type ReactElement, useEffect, useRef, useState } from 'react'
import { Icon } from '@/components/ui'
import { DONE_MS } from './AddDot.const'

export type Add = () => void | boolean | Promise<boolean | void>

interface AddDotProps {
  onAdd: Add
  label: string
  /** it is in already, and the check stays */
  isIn?: boolean | undefined
}

// The plus turns into a check as the finger lifts, not once it is saved; it turns back when that fails.
export function AddDot({ onAdd, label, isIn }: AddDotProps): ReactElement {
  const [wasAdded, setIsDone] = useState(false)
  const isDone = isIn ?? wasAdded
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
      aria-pressed={isIn}
      onClick={() => void press()}
    >
      <span>
        <Icon name={isDone ? 'check' : 'plus'} />
      </span>
    </button>
  )
}
