import type { ReactElement } from 'react'
import { Icon } from '@/components/ui'

interface TurnButtonProps {
  icon: string
  label: string
  disabled: boolean
  onClick: () => void
}

export function TurnButton({ icon, label, disabled, onClick }: TurnButtonProps): ReactElement {
  return (
    <button type="button" className="iconbtn" aria-label={label} disabled={disabled} onClick={onClick}>
      <Icon name={icon} />
    </button>
  )
}
