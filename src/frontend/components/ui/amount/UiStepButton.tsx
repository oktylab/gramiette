import type { ReactElement } from 'react'
import { UiIcon } from '@/frontend/components/ui/icon/UiIcon'
import { UI_STEP_BUTTON_LOOK } from '@/frontend/config/ui/uiAmountLooks'
import type { useUiHeldSteps } from '@/frontend/hooks/ui/useUiHeldSteps'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiStepButtonProps {
  icon: 'minus' | 'plus'
  look: string
  label: string
  pressing: ReturnType<ReturnType<typeof useUiHeldSteps>>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiStepButton({ icon, look, label, pressing }: UiStepButtonProps): ReactElement {
  return (
    <button
      type="button"
      className={uiLooks(UI_STEP_BUTTON_LOOK, look)}
      data-press="now"
      aria-label={label}
      onContextMenu={(event) => event.preventDefault()}
      {...pressing}
    >
      <UiIcon name={icon} />
    </button>
  )
}
