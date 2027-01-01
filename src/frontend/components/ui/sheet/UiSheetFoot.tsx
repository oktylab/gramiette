import { type ReactElement, type ReactNode, use } from 'react'
import { UI_SHEET_FOOT_LOOKS } from '@/frontend/config/ui/uiSheetLooks'
import { UiSheetSlot } from '@/frontend/hooks/ui/useUiOpenSheet'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'
import { UiButton } from '@/frontend/components/ui/choice/UiButton'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiSheetFootProps {
  label: ReactNode
  look?: 'primary' | 'plain'
  isSmall?: boolean
  isOff?: boolean
  onGo?: () => void | Promise<unknown>
  children?: ReactNode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiSheetFoot({
  label,
  look = 'primary',
  isSmall,
  isOff,
  onGo,
  children,
}: UiSheetFootProps): ReactElement {
  const place = use(UiSheetSlot) === undefined ? 'page' : 'sheet'
  return (
    <div className={uiLooks(UI_SHEET_FOOT_LOOKS[place], isSmall && 'items-center')} data-sheet-foot="">
      {children}
      <UiButton look={look} size={isSmall ? 'small' : 'large'} isOff={isOff} onClick={onGo && (() => void onGo())}>
        {label}
      </UiButton>
    </div>
  )
}
