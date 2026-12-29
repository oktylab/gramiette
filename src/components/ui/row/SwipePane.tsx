import type { ReactElement } from 'react'
import { Icon } from '@/components/ui/icon/Icon'

interface SwipePaneProps {
  className: string
  icon: string
  label?: string
  isOpen: boolean
  onAct: () => void
}

// It lies still behind the row, which moves off it. At rest nobody can reach it.
export function SwipePane({ className, icon, label, isOpen, onAct }: SwipePaneProps): ReactElement {
  return (
    <div className={`swpane ${className}`} aria-hidden={!isOpen || undefined} inert={!isOpen || undefined}>
      <button type="button" tabIndex={isOpen ? 0 : -1} onClick={onAct}>
        <span className="lab">
          <Icon name={icon} />
          <b>{label}</b>
        </span>
      </button>
    </div>
  )
}
