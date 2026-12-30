import type { ReactElement, ReactNode } from 'react'
import { Icon } from '@/components/ui/icon/Icon'
import { useApp } from '@/page/app/useApp'

interface SheetHeadProps {
  titleId: string
  title: ReactNode
  action: ReactNode
  onSlot: (slot: HTMLElement | null) => void
  isSecond: boolean
  hasBar: boolean
  onBack?: (() => void) | undefined
  onClose: () => void
}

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
