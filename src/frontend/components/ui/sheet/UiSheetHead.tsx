import type { ReactElement, ReactNode } from 'react'
import { UiIconButton } from '@/frontend/components/ui/icon/UiIconButton'
import { UI_SHEET_LOOKS, UI_SHEET_SIZE_LOOKS, UI_SHEET_TITLE_LOOK } from '@/frontend/config/ui/uiSheetLooks'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'
import { useApp } from '@/frontend/hooks/app/useApp'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiSheetHeadProps {
  titleId: string
  title: ReactNode
  action: ReactNode
  onSlot: (slot: HTMLElement | null) => void
  isSecond: boolean
  size: keyof typeof UI_SHEET_SIZE_LOOKS
  look: keyof typeof UI_SHEET_LOOKS
  onBack?: (() => void) | undefined
  onClose: (() => void) | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiSheetHead(props: UiSheetHeadProps): ReactElement {
  const { titleId, title, action, onSlot, isSecond, size, look, onBack, onClose } = props
  const { t } = useApp()
  return (
    <div
      className={uiLooks(
        'sticky top-0 z-5 -mx-bleed px-bleed pt-10',
        UI_SHEET_SIZE_LOOKS[size].head,
        UI_SHEET_LOOKS[look].head,
      )}
      data-sheet-head=""
    >
      <div className="mx-auto mb-12 h-5 w-36 touch-none rounded-pill bg-label-4" />
      <div className="flex min-h-40 flex-wrap items-center gap-x-10 gap-y-4">
        {onClose && (isSecond || onBack) && (
          <UiIconButton
            as={<button type="button" className="-ms-11 -me-8" />}
            icon="chevronLeft"
            label={t('common.back')}
            onClick={onBack ?? onClose}
          />
        )}
        <h2 id={titleId} className={uiLooks('min-w-0 flex-[1_1_min-content]', UI_SHEET_TITLE_LOOK)}>
          {title}
        </h2>
        {action}
        <div ref={onSlot} className="flex flex-none empty:hidden" />
        {onClose && (!isSecond || onBack) && size !== 'bar' && (
          <UiIconButton look="round" icon="xmark" label={t('common.close')} onClick={onClose} />
        )}
      </div>
    </div>
  )
}
