import type { MouseEvent, ReactElement, ReactNode } from 'react'
import type { Pace } from './HeldPress'
import { Icon } from './Icon'
import { type Direction, useHeldSteps } from './useHeldSteps'

interface StepButtonsProps {
  className: string
  /** what is made more or less */
  name?: string | undefined
  /** `count` is 0 for a tap, and which step it is while the button is held */
  onStep: (direction: Direction, count: number) => void
  pace: Pace
  children: ReactNode
}

const ENDS = {
  less: { sign: '−', icon: 'minus', direction: -1 },
  more: { sign: '+', icon: 'plus', direction: 1 },
} as const
// holding a button is for more steps, not for the menu of the browser
const noMenu = (event: MouseEvent): void => event.preventDefault()

// A field between a minus and a plus.
export function StepButtons({ className, name = '', onStep, pace, children }: StepButtonsProps): ReactElement {
  const pressing = useHeldSteps(onStep, pace)
  const end = ({ sign, icon, direction }: (typeof ENDS)[keyof typeof ENDS]): ReactElement => (
    <button type="button" aria-label={`${sign} ${name}`.trim()} onContextMenu={noMenu} {...pressing(direction)}>
      <Icon name={icon} />
    </button>
  )
  return (
    <div className={className}>
      {end(ENDS.less)}
      {children}
      {end(ENDS.more)}
    </div>
  )
}
