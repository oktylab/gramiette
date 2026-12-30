'use client'
import { createPortal } from 'react-dom'
import { type ReactElement, type ReactNode, useId, useState } from 'react'
import { OwnPlace } from '@/components/ui/wait/OwnPlace'
import { SheetHead } from './SheetHead'
import { SheetSlot, useOpenSheet } from './useOpenSheet'

interface SheetProps {
  open: boolean
  title?: ReactNode
  action?: ReactNode
  labelledBy?: string
  full?: boolean
  hasBar?: boolean
  isBeside?: boolean
  onBack?: () => void
  onClose: () => void
  children: ReactNode
}

export function Sheet(props: SheetProps): ReactElement | null {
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
  if (!open) return null
  if (typeof document === 'undefined') return <OwnPlace>{children}</OwnPlace>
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
        <SheetSlot value={slot}>
          <OwnPlace>{children}</OwnPlace>
        </SheetSlot>
      </div>
    </>,
    document.body,
  )
}
