import type { ReactElement, ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { MAP_CREDITS } from '@/frontend/config/map/map'
import { useActivityFloorSlot } from '@/frontend/features/activity/hooks/panel/useActivityFloorSlot'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityMapCreditProps {
  children: ReactNode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityMapCredit({ children }: ActivityMapCreditProps): ReactElement | null {
  const floor = useActivityFloorSlot()
  if (!floor) return null
  return createPortal(
    <div className="flex flex-wrap-reverse items-center gap-x-10 gap-y-4 *:pointer-events-auto">
      {children}
      <p className="ms-auto flex animate-credit gap-4 text-10/[1.3125rem] text-label-2 text-shadow-halo">
        <span>©</span>
        {MAP_CREDITS.map(({ text, href }) => (
          <a key={href} href={href} target="_blank" rel="noreferrer">
            {text}
          </a>
        ))}
      </p>
    </div>,
    floor,
  )
}
