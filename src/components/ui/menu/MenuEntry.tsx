import type { ReactElement } from 'react'
import { Icon } from '@/components/ui/icon/Icon'

export interface MenuAction {
  label: string
  icon?: string
  onClick: () => void
  danger?: boolean
  checked?: boolean
}

export type MenuItem = MenuAction | 'line' | false | null | undefined

export function MenuEntry({ action, onClose }: { action: MenuAction; onClose: () => void }): ReactElement {
  const { label, icon, onClick, danger, checked } = action
  return (
    <button
      type="button"
      role={checked === undefined ? 'menuitem' : 'menuitemradio'}
      aria-checked={checked}
      className={danger ? 'danger' : ''}
      onClick={() => {
        onClose()
        onClick()
      }}
    >
      {icon && <Icon name={icon} />}
      <span className="min-w-0 flex-1">{label}</span>
      {checked && <Icon name="check" />}
    </button>
  )
}
