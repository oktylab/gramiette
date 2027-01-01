import type { ReactElement } from 'react'
import { UiIconButton } from '@/frontend/components/ui/icon/UiIconButton'
import { useApp } from '@/frontend/hooks/app/useApp'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiCalendarHeadProps {
  name: string
  canTurn: (by: number) => boolean
  onTurn: (by: number) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiCalendarHead({ name, canTurn, onTurn }: UiCalendarHeadProps): ReactElement {
  const { t } = useApp()
  return (
    <div className="flex items-center gap-8">
      <span className="me-auto text-20 font-650 tracking-15" aria-live="polite">
        {name}
      </span>
      <UiIconButton
        look="round"
        icon="chevronLeft"
        label={t('common.previous')}
        isOff={!canTurn(-1)}
        onClick={() => onTurn(-1)}
      />
      <UiIconButton
        look="round"
        icon="chevronRight"
        label={t('common.next')}
        isOff={!canTurn(1)}
        onClick={() => onTurn(1)}
      />
    </div>
  )
}
