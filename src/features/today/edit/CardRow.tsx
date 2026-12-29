import type { ReactElement, ReactNode } from 'react'
import { Icon } from '@/components/ui'
import { useApp } from '@/page/app/useApp'

interface CardRowProps {
  name: string
  isFirst: boolean
  isLast: boolean
  onMove: (step: -1 | 1) => void
  /** the switch, where the card can be switched off */
  children: ReactNode
}

export function CardRow({ name, isFirst, isLast, onMove, children }: CardRowProps): ReactElement {
  const { t } = useApp()
  return (
    <div className="edit-r">
      <button
        type="button"
        className="iconbtn sm"
        disabled={isFirst}
        aria-label={t('today.edit.up.aria', { name })}
        onClick={() => onMove(-1)}
      >
        <Icon name="arrowUp" />
      </button>
      <button
        type="button"
        className="iconbtn sm"
        disabled={isLast}
        aria-label={t('today.edit.down.aria', { name })}
        onClick={() => onMove(1)}
      >
        <Icon name="arrowDown" />
      </button>
      <span className="min-w-0 flex-1">{name}</span>
      {children}
    </div>
  )
}
