import type { ReactElement } from 'react'
import { MAP_CREDITS } from '@/frontend/config/map/map'
import { ACTIVITY_CREDIT_LOOKS } from '@/frontend/features/activity/config/activityMap'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityMapCreditProps {
  isReplay: boolean
  hasButton: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityMapCredit({ isReplay, hasButton }: ActivityMapCreditProps): ReactElement {
  const underLine = hasButton ? 'button' : 'alone'
  const place = isReplay ? 'replay' : underLine

  return (
    <p
      className={uiLooks(
        'absolute right-(--beside) z-1 flex transform-[translateY(var(--at,0))] animate-credit gap-4 text-10/[1.3125rem] text-label-2 text-shadow-halo max-[350px]:mb-26 tuning:bottom-[calc(var(--sheet-high,330px)+2px)] tuning:-translate-y-(--at,0px)',
        ACTIVITY_CREDIT_LOOKS[place],
      )}
      data-rides=""
    >
      <span>©</span>
      {MAP_CREDITS.map(({ text, href }) => (
        <a key={href} href={href} target="_blank" rel="noreferrer">
          {text}
        </a>
      ))}
    </p>
  )
}
