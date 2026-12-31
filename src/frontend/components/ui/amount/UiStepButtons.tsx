import type { ReactElement, ReactNode } from 'react'
import { UI_STEPPER_PACE } from '@/frontend/config/ui/ui'
import { UI_STEPPER_LOOKS } from '@/frontend/config/ui/uiAmountLooks'
import { type UiDirection, useUiHeldSteps } from '@/frontend/hooks/ui/useUiHeldSteps'
import { UiStepButton } from './UiStepButton'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiStepButtonsProps {
  size: keyof typeof UI_STEPPER_PACE
  name?: string | undefined
  onStep: (direction: UiDirection, count: number) => void
  children: ReactNode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiStepButtons({ size, name = '', onStep, children }: UiStepButtonsProps): ReactElement {
  const pressing = useUiHeldSteps(onStep, UI_STEPPER_PACE[size])
  const look = UI_STEPPER_LOOKS[size]
  return (
    <div className={look.box} data-stepper={size}>
      <UiStepButton icon="minus" look={look.button} label={`− ${name}`.trim()} pressing={pressing(-1)} />
      {children}
      <UiStepButton icon="plus" look={look.button} label={`+ ${name}`.trim()} pressing={pressing(1)} />
    </div>
  )
}
