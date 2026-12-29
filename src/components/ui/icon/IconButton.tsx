import type { ReactElement } from 'react'
import { Icon } from './Icon'

interface IconButtonProps {
  icon: string
  label: string
  onClick: () => void
}

// The one other thing to do with a card or a row. Only more than one thing asks for a menu.
export function IconButton({ icon, label, onClick }: IconButtonProps): ReactElement {
  return (
    <button type="button" className="iconbtn bare" aria-label={label} onClick={onClick}>
      <Icon name={icon} />
    </button>
  )
}
