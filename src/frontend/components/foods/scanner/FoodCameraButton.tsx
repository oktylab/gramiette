import type { ReactElement } from 'react'
import { UiIcon } from '@/frontend/components/ui'
import { FOOD_CAMERA_BUTTON_LOOKS } from '@/frontend/config/foods/foodLooks'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodCameraButtonProps {
  look: keyof typeof FOOD_CAMERA_BUTTON_LOOKS
  label: string
  icon?: string
  isOn?: boolean
  onClick: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodCameraButton({ look, label, icon, isOn, onClick }: FoodCameraButtonProps): ReactElement {
  return (
    <button
      type="button"
      data-press="now"
      className={uiLooks(
        'absolute bottom-14 z-1 grid place-items-center rounded-circle pressed:scale-94',
        FOOD_CAMERA_BUTTON_LOOKS[look],
      )}
      aria-label={label}
      aria-pressed={isOn}
      onClick={onClick}
    >
      {icon && <UiIcon name={icon} isFilled={isOn} />}
    </button>
  )
}
