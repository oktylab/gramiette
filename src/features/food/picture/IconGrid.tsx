import { type ReactElement, useLayoutEffect, useRef } from 'react'
import type { FoodIcon } from '@/domain/foodIcons'

interface IconGridProps {
  icons: readonly FoodIcon[]
  value: FoodIcon | null
  label: string
  onChoose: (icon: FoodIcon) => void
}

// The one it has now is brought to the middle of the sheet.
export function IconGrid({ icons, value, label, onChoose }: IconGridProps): ReactElement {
  const now = useRef<HTMLButtonElement>(null)
  useLayoutEffect(() => {
    now.current?.scrollIntoView({ block: 'center' })
  }, [])
  return (
    <div className="pics" role="radiogroup" aria-label={label}>
      {icons.map((icon) => (
        <button
          key={icon}
          ref={icon === value ? now : undefined}
          type="button"
          role="radio"
          aria-checked={icon === value}
          aria-label={icon}
          onClick={() => onChoose(icon)}
        >
          <img src={`/foods/${icon}.svg`} alt="" />
        </button>
      ))}
    </div>
  )
}
