import type { ReactElement } from 'react'
import { Icon } from './Icon'

interface IconButtonProps {
  icon: string
  label: string
  isSmall?: boolean
  onClick: () => void
}

export function IconButton({ icon, label, isSmall = false, onClick }: IconButtonProps): ReactElement {
  const look = ['iconbtn bare', icon === 'plus' && 'plus', isSmall && 'sm'].filter(Boolean).join(' ')
  return (
    <button type="button" className={look} aria-label={label} onClick={onClick}>
      <Icon name={icon} />
    </button>
  )
}
