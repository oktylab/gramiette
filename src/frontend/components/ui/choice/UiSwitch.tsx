import type { ReactElement } from 'react'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'
import { phoneHaptics } from '@/frontend/services/phone/PhoneHaptics'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiSwitchProps {
  isOn: boolean
  onChange: (checked: boolean) => void
  label: string
  isOff?: boolean | undefined
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiSwitch({ isOn, onChange, label, isOff }: UiSwitchProps): ReactElement {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isOn}
      aria-label={label}
      disabled={isOff}
      className={uiLooks(
        'relative h-32 w-52 flex-none rounded-pill transition-[background,box-shadow] duration-med ease-soft before:absolute before:-inset-8 after:absolute after:top-4 after:left-4 after:size-24 after:rounded-pill after:move-knob disabled:opacity-40 in-data-[pressed=ink]:after:scale-84 pressed:after:scale-84',
        isOn
          ? 'bg-accent shadow-[inset_0_0_0_2px_var(--color-accent)] after:translate-x-20 after:scale-100 after:bg-on-accent'
          : 'shadow-[inset_0_0_0_2px_var(--color-edge)] after:scale-67 after:bg-edge',
      )}
      onClick={() => {
        phoneHaptics.feel(isOn ? 'off' : 'on')
        onChange(!isOn)
      }}
    />
  )
}
