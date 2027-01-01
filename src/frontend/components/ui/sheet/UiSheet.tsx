import { createPortal } from 'react-dom'
import { type ReactElement, type ReactNode, useId, useState } from 'react'
import { UiWaiting } from '@/frontend/components/ui/wait/UiWaiting'
import { UiSheetHead } from './UiSheetHead'
import { UiSheetSlot, useUiOpenSheet } from '@/frontend/hooks/ui/useUiOpenSheet'
import { UiPlaceContext } from '@/frontend/hooks/ui/useUiPlace'
import {
  UI_SHEET_LOOK,
  UI_SHEET_LOOKS,
  UI_SHEET_SIZE_LOOKS,
  UI_SHEET_STATE_LOOK,
} from '@/frontend/config/ui/uiSheetLooks'
import { uiOpenSheets } from '@/frontend/services/ui/uiOpenSheets'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiSheetProps {
  isOpen: boolean
  title?: ReactNode
  action?: ReactNode
  labelledBy?: string
  size?: keyof typeof UI_SHEET_SIZE_LOOKS
  isBeside?: boolean
  look?: keyof typeof UI_SHEET_LOOKS
  onBack?: (() => void) | undefined
  onClose: (() => void) | null
  children: ReactNode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiSheet(props: UiSheetProps): ReactElement | null {
  const { isOpen, title, action, size = 'plain', isBeside = false, look = 'plain', onBack, onClose, children } = props
  const close = (): void => onClose?.()
  const { sheetRef, scrimRef } = useUiOpenSheet(isOpen, close, isBeside)
  const titleId = useId()
  const [slot, setSlot] = useState<HTMLElement | null>(null)
  const [opened, setOpened] = useState({ open: false, isSecond: false })
  if (opened.open !== isOpen) setOpened({ open: isOpen, isSecond: isOpen && uiOpenSheets().length > 0 })
  if (!isOpen) return null
  if (typeof document === 'undefined') return <UiWaiting hasFields>{children}</UiWaiting>
  const { labelledBy = title ? titleId : undefined } = props
  const dialog = {
    role: 'dialog',
    'aria-modal': !isBeside && size !== 'bar',
    'aria-labelledby': labelledBy,
    tabIndex: -1,
  }
  return createPortal(
    <>
      <div
        ref={scrimRef}
        aria-hidden
        className={uiLooks(
          'fixed inset-0 animate-shade touch-none overscroll-none data-closing:animate-shade-out',
          UI_SHEET_SIZE_LOOKS[size].shade,
          isBeside ? 'pointer-events-none' : 'bg-shade peer-not-data-closing/sheet:bg-transparent',
        )}
        data-appears=""
        onClick={close}
      />
      <div
        ref={sheetRef}
        className={uiLooks(
          'peer/sheet',
          UI_SHEET_LOOK,
          UI_SHEET_STATE_LOOK,
          UI_SHEET_SIZE_LOOKS[size].box,
          UI_SHEET_LOOKS[look].box,
        )}
        data-sheet={size}
        data-appears=""
        {...dialog}
      >
        <UiSheetHead
          titleId={titleId}
          title={title}
          action={action}
          onSlot={setSlot}
          isSecond={opened.isSecond}
          onBack={onBack}
          size={size}
          look={look}
          onClose={onClose}
        />
        <UiSheetSlot value={slot}>
          <UiPlaceContext value="plain">
            <UiWaiting hasFields>{children}</UiWaiting>
          </UiPlaceContext>
        </UiSheetSlot>
      </div>
    </>,
    document.body,
  )
}
