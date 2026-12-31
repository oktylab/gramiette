import { type ReactElement, useLayoutEffect, useRef } from 'react'
import { UI_CHOICE_LOOKS, UI_CHOICE_PRESSES, type UiChoiceLook } from '@/frontend/config/ui/uiChoiceLooks'
import { uiPlacePill } from '@/frontend/services/ui/uiPlacePill'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'
import type { UiOption } from '@/frontend/utils/ui/uiParts'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiChoiceProps {
  options: UiOption[]
  label?: string
  look?: UiChoiceLook
  isMany?: boolean
  canRepeat?: boolean | undefined
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiChoice(props: UiChoiceProps): ReactElement {
  const { options, label, look = 'segments', isMany = false, canRepeat = isMany } = props
  const looks = UI_CHOICE_LOOKS[look]
  const hasPill = !!looks.pill
  const box = useRef<HTMLDivElement>(null)
  const chosen = options.findIndex(({ isOn }) => isOn)
  useLayoutEffect(
    () => (hasPill && box.current ? uiPlacePill(box.current) : undefined),
    [hasPill, chosen, options.length],
  )
  return (
    <div
      ref={box}
      className={uiLooks(looks.box, looks.pill)}
      role={isMany ? 'group' : 'radiogroup'}
      aria-label={label}
      data-many={options.length > 3 || undefined}
    >
      {options.map(({ label: name, isOn, onPick }, i) => (
        <button
          key={i}
          type="button"
          {...(isMany ? { 'aria-pressed': isOn } : { role: 'radio', 'aria-checked': isOn })}
          className={looks.option}
          data-press={UI_CHOICE_PRESSES[look]}
          onClick={isOn && !canRepeat ? undefined : onPick}
        >
          {name}
        </button>
      ))}
    </div>
  )
}
