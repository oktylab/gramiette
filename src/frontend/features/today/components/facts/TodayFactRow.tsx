import type { ReactElement, ReactNode } from 'react'
import type { UiEmoji } from '@/frontend/config/ui/uiEmojis'
import { TODAY_FACT_LOOK, TODAY_LINE_LOOK } from '@/frontend/features/today/config/today'
import { FoodPic } from '@/frontend/components/foods/picture/FoodPic'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface TodayFactRowProps {
  picture: UiEmoji
  place?: string
  title: string
  value?: string | undefined
  onOpen?: (() => void) | null
  action: ReactNode
  children?: ReactNode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function TodayFactRow({
  picture,
  place,
  title,
  value,
  onOpen,
  action,
  children,
}: TodayFactRowProps): ReactElement {
  const inside = (
    <>
      <span className="flex min-h-44 max-w-full min-w-0 flex-auto items-center font-600 tracking-10">{title}</span>
      {value && <span className="font-650 tabular-nums">{value}</span>}
      {children}
    </>
  )
  return (
    <div className={TODAY_FACT_LOOK}>
      <FoodPic src={null} icon={picture} place={place} />
      {onOpen === undefined ? (
        <div className={TODAY_LINE_LOOK}>{inside}</div>
      ) : (
        <button type="button" className={TODAY_LINE_LOOK} disabled={!onOpen} onClick={() => onOpen?.()}>
          {inside}
        </button>
      )}
      {action}
    </div>
  )
}
