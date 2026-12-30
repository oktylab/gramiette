import type { ReactElement, ReactNode } from 'react'
import { Icon } from '@/components/ui/icon/Icon'
import { useApp } from '@/page/app/useApp'

interface SheetHeadProps {
  titleId: string
  title: ReactNode
  /** at the end of the title */
  action: ReactNode
  /** for what the content puts there (SheetActions) */
  onSlot: (slot: HTMLElement | null) => void
  /** opened from another sheet, which is there again after it */
  isSecond: boolean
  /** the button of the bar that opened it closes it */
  hasBar: boolean
  /** back without closing; without it the arrow of a second sheet closes that one */
  onBack?: (() => void) | undefined
  onClose: () => void
}

// A sheet is pulled down by this part of it.
export function SheetHead(props: SheetHeadProps): ReactElement {
  const { titleId, title, action, onSlot, isSecond, hasBar, onBack, onClose } = props
  const { t } = useApp()
  return (
    <div className="sheet-hd">
      <div className="grab" />
      <div className="sheet-t">
        {(isSecond || onBack) && (
          <button
            type="button"
            className="iconbtn bare sheet-back"
            aria-label={t('common.back')}
            onClick={onBack ?? onClose}
          >
            <Icon name="chevronLeft" />
          </button>
        )}
        <h3 id={titleId}>{title}</h3>
        {action}
        <div ref={onSlot} className="sheet-slot" />
        {(!isSecond || onBack) && !hasBar && (
          <button type="button" className="iconbtn" aria-label={t('common.close')} onClick={onClose}>
            <Icon name="xmark" />
          </button>
        )}
      </div>
    </div>
  )
}
