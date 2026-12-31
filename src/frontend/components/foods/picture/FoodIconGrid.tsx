import { type ReactElement, useLayoutEffect, useRef } from 'react'
import type { FoodIcon } from '@/shared/enums/foodIcons'
import { uiEmoji } from '@/frontend/utils/ui/uiEmoji'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodIconGridProps {
  icons: readonly FoodIcon[]
  value: FoodIcon | null
  label: string
  onPick: (icon: FoodIcon) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodIconGrid({ icons, value, label, onPick }: FoodIconGridProps): ReactElement {
  const now = useRef<HTMLButtonElement>(null)
  useLayoutEffect(() => {
    now.current?.scrollIntoView({ block: 'center' })
  }, [])
  return (
    <div className="-mx-10 grid grid-cols-[repeat(auto-fill,minmax(56px,1fr))]" role="radiogroup" aria-label={label}>
      {icons.map((icon) => (
        <button
          key={icon}
          ref={icon === value ? now : undefined}
          type="button"
          role="radio"
          className="grid h-60 place-items-center rounded-field aria-checked:bg-soft aria-checked:shadow-focus"
          aria-checked={icon === value}
          aria-label={icon}
          onClick={() => onPick(icon)}
        >
          <img className="size-40" src={uiEmoji(icon)} alt="" />
        </button>
      ))}
    </div>
  )
}
