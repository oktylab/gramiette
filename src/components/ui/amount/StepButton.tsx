import type { ReactElement } from 'react'
import { Icon } from '@/components/ui/icon/Icon'
import type { useHeldSteps } from './useHeldSteps'

interface StepButtonProps {
  icon: 'minus' | 'plus'
  label: string
  pressing: ReturnType<ReturnType<typeof useHeldSteps>>
}

export function StepButton({ icon, label, pressing }: StepButtonProps): ReactElement {
  // holding it is for more steps, not for the menu of the browser
  return (
    <button type="button" aria-label={label} onContextMenu={(event) => event.preventDefault()} {...pressing}>
      <Icon name={icon} />
    </button>
  )
}
