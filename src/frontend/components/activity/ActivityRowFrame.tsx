import type { ReactElement, ReactNode } from 'react'
import { UiRowFrame, UiTick } from '@/frontend/components/ui'
import type { ActivityRowLook } from '@/frontend/config/activity'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityRowFrameProps {
  look?: ActivityRowLook
  isPicked?: boolean
  isOff?: boolean
  onClick: () => void
  children: ReactNode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityRowFrame(props: ActivityRowFrameProps): ReactElement {
  const { look = 'plain', isPicked, isOff, onClick, children } = props
  return (
    <UiRowFrame
      look={look === 'day' ? 'fact' : 'picture'}
      as={
        <button
          type="button"
          className="[--line-from:calc(var(--spacing-bleed)+56px)] disabled:*:opacity-50"
          aria-pressed={isPicked}
          disabled={isOff}
        />
      }
      onClick={onClick}
    >
      {children}
      {isPicked !== undefined && !isOff && <UiTick isOn={isPicked} />}
    </UiRowFrame>
  )
}
