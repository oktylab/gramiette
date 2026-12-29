'use client'
import { type ReactNode, type ReactPortal, useId } from 'react'
import { createPortal } from 'react-dom'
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
  /** what it lies over stays in use, as a map whose look is chosen here */
  isBeside?: boolean
  onClose: () => void
  children: ReactNode
}

export function Sheet(props: SheetProps): ReactPortal | null {
  const { open, title, action, full, isBeside = false, onClose, children } = props
  const { sheetRef, scrimRef } = useOpenSheet(open, onClose, isBeside)
  const titleId = useId()
  // pages are also drawn at the build, where there is no document
  if (!open || typeof document === 'undefined') return null
  const { labelledBy = title ? titleId : undefined } = props
  const dialog = { role: 'dialog', 'aria-modal': !isBeside, 'aria-labelledby': labelledBy, tabIndex: -1 }
  return createPortal(
    <>
      <div ref={scrimRef} className={isBeside ? 'scrim beside' : 'scrim'} onClick={onClose} />
      <div ref={sheetRef} className={full ? 'sheet full' : 'sheet'} {...dialog}>
        <SheetHead titleId={titleId} title={title} action={action} />
        {children}
      </div>
    </>,
    document.body,
  )
}
