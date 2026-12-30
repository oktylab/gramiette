'use client'
import { type ReactNode, type ReactPortal, useId, useState } from 'react'
import { createPortal } from 'react-dom'
import { SheetSlot } from './SheetSlot'
import { SheetHead } from './SheetHead'
import { useOpenSheet } from './useOpenSheet'

interface SheetProps {
  open: boolean
  title?: ReactNode
  action?: ReactNode
  /** of a sheet whose title is somewhere in its content */
  labelledBy?: string
  /** a fixed tall height, for a search whose results must stand under the field and not below the keyboard */
  full?: boolean
  /** as high as `full`, with the bar over its end: it belongs to a button of the bar */
  hasBar?: boolean
  /** what it lies over stays in use, as a map whose look is chosen here */
  isBeside?: boolean
  /** to what it was opened from, while closing it goes to the page */
  onBack?: () => void
  onClose: () => void
  children: ReactNode
}

export function Sheet(props: SheetProps): ReactPortal | null {
  const { open, title, action, full, hasBar = false, isBeside = false, onBack, onClose, children } = props
  const { sheetRef, scrimRef } = useOpenSheet(open, onClose, isBeside)
  const titleId = useId()
  const [slot, setSlot] = useState<HTMLElement | null>(null)
  const [opened, setOpened] = useState({ open: false, isSecond: false })
  if (opened.open !== open)
    setOpened({
      open,
      isSecond: open && typeof document !== 'undefined' && !!document.querySelector('.sheet[role=dialog]'),
    })
  // pages are also drawn at the build, where there is no document
  if (!open || typeof document === 'undefined') return null
  const { labelledBy = title ? titleId : undefined } = props
  const dialog = { role: 'dialog', 'aria-modal': !isBeside && !hasBar, 'aria-labelledby': labelledBy, tabIndex: -1 }
  return createPortal(
    <>
      <div ref={scrimRef} className={isBeside ? 'scrim beside' : 'scrim'} onClick={onClose} />
      <div
        ref={sheetRef}
        className={['sheet', full && 'full', hasBar && 'full has-bar'].filter(Boolean).join(' ')}
        {...dialog}
      >
        <SheetHead
          titleId={titleId}
          title={title}
          action={action}
          onSlot={setSlot}
          isSecond={opened.isSecond}
          onBack={onBack}
          hasBar={hasBar}
          onClose={onClose}
        />
        <SheetSlot value={slot}>{children}</SheetSlot>
      </div>
    </>,
    document.body,
  )
}
