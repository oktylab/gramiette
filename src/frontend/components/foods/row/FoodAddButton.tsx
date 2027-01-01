import { type ReactElement, useEffect, useRef, useState } from 'react'
import { UiIcon } from '@/frontend/components/ui'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'
import type { FoodAdd } from '@/frontend/schemas/foods/foodRow'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodAddButtonProps {
  onAdd: FoodAdd
  label: string
  isIn?: boolean | undefined
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodAddButton({ onAdd, label, isIn }: FoodAddButtonProps): ReactElement {
  const [wasAdded, setWasAdded] = useState(false)
  const isDone = isIn ?? wasAdded
  const timer = useRef<number | undefined>(undefined)
  const isBusy = useRef(false)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  async function press(): Promise<void> {
    if (isBusy.current) return
    isBusy.current = true
    window.clearTimeout(timer.current)
    setWasAdded(true)
    const isAdded = await onAdd()
    isBusy.current = false
    if (isAdded === false) setWasAdded(false)
    else timer.current = window.setTimeout(() => setWasAdded(false), 900)
  }

  return (
    <button
      type="button"
      data-press="now"
      className="group grid w-58 flex-none place-items-center [--on:transparent]"
      aria-label={label}
      aria-pressed={isIn}
      onClick={() => void press()}
    >
      <span
        className={uiLooks(
          'grid size-40 place-items-center rounded-circle text-18 move-added group-pressed:duration-press',
          isDone
            ? 'bg-accent text-on-accent'
            : 'text-label group-pressed:bg-[linear-gradient(var(--color-press),var(--color-press))]',
          isIn ? 'scale-70' : 'group-pressed:scale-94',
        )}
      >
        <UiIcon name={isDone ? 'check' : 'plus'} />
      </span>
    </button>
  )
}
