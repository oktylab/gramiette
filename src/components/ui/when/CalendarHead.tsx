import type { ReactElement } from 'react'
import { Icon } from '@/components/ui/icon/Icon'
import { useApp } from '@/page/app/useApp'

interface CalendarHeadProps {
  name: string
  canTurn: (by: number) => boolean
  onTurn: (by: number) => void
}

export function CalendarHead({ name, canTurn, onTurn }: CalendarHeadProps): ReactElement {
  const { t } = useApp()
  return (
    <div className="when-h">
      <span className="when-n" aria-live="polite">
        {name}
      </span>
      <button
        type="button"
        className="iconbtn"
        aria-label={t('common.previous')}
        disabled={!canTurn(-1)}
        onClick={() => onTurn(-1)}
      >
        <Icon name="chevronLeft" />
      </button>
      <button
        type="button"
        className="iconbtn"
        aria-label={t('common.next')}
        disabled={!canTurn(1)}
        onClick={() => onTurn(1)}
      >
        <Icon name="chevronRight" />
      </button>
    </div>
  )
}
