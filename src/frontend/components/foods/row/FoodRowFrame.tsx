import type { ReactElement, ReactNode } from 'react'
import { FOOD_ROW_LOOK } from '@/frontend/config/foods/foodLooks'
import { UI_LINE_LOOKS } from '@/frontend/config/ui/uiRows'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodRowFrameProps {
  onOpen?: (() => void) | undefined
  end?: ReactNode
  children: ReactNode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodRowFrame({ onOpen, end, children }: FoodRowFrameProps): ReactElement {
  return (
    <div
      className={uiLooks('relative flex min-w-0 items-stretch in-data-swipe:bg-inherit', UI_LINE_LOOKS.picture)}
      data-row=""
    >
      {onOpen ? (
        <button type="button" className={FOOD_ROW_LOOK} data-press="row" onClick={onOpen}>
          {children}
        </button>
      ) : (
        <div className={FOOD_ROW_LOOK}>{children}</div>
      )}
      {end}
    </div>
  )
}
