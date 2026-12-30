'use client'
import type { ReactElement, ReactNode } from 'react'
import { useSwipeRow } from '@/page/gestures/rows/useSwipeRow'
import { SwipePane } from './SwipePane'

interface SwipeRowProps {
  children: ReactNode
  onDelete?: () => void
  onCopy?: () => void
  deleteLabel?: string
  copyLabel?: string
  deleteIcon?: string
  copyIcon?: string
  /** the delete side only changes the row, as with a star or a tick: it stays, and its pane is ink, not red */
  keeps?: boolean
  /** says to a list which row it is */
  'data-entry'?: string
}

// Toward the start of the line it deletes, toward the end it copies.
export function SwipeRow({
  children,
  onDelete,
  onCopy,
  deleteLabel,
  copyLabel,
  deleteIcon = 'trash',
  copyIcon = 'copy',
  keeps,
  ...data
}: SwipeRowProps): ReactElement {
  const { outerRef, frontRef, openSide, act, handlers } = useSwipeRow({
    can: { copy: !!onCopy, delete: !!onDelete },
    keeps,
    onCommit: (side) => (side === 'delete' ? onDelete?.() : onCopy?.()),
  })
  return (
    <div ref={outerRef} className="swrow" {...data} {...handlers}>
      {onCopy && (
        <SwipePane
          className="cp"
          icon={copyIcon}
          label={copyLabel}
          isOpen={openSide === 'copy'}
          onAct={() => act('copy')}
        />
      )}
      {onDelete && (
        <SwipePane
          className={keeps ? 'del keeps' : 'del'}
          icon={deleteIcon}
          label={deleteLabel}
          isOpen={openSide === 'delete'}
          onAct={() => act('delete')}
        />
      )}
      <div ref={frontRef} className="swfront">
        {children}
      </div>
    </div>
  )
}
