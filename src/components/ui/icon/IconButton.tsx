import type { ReactElement } from 'react'
import { Icon } from './Icon'

interface IconButtonProps {
  icon: string
  label: string
  /** in a row of others that are, so that all of them line up */
  isSmall?: boolean
  onClick: () => void
}

// The one other thing to do with a card or a row. Only more than one thing asks for a menu.
export function IconButton({ icon, label, isSmall = false, onClick }: IconButtonProps): ReactElement {
  const look = ['iconbtn bare', icon === 'plus' && 'plus', isSmall && 'sm'].filter(Boolean).join(' ')
  return (
    <button type="button" className={look} aria-label={label} onClick={onClick}>
      <Icon name={icon} />
    </button>
  )
}
