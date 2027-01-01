import type { ReactElement } from 'react'
import { UiIcon } from '@/frontend/components/ui/icon/UiIcon'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'
import type { UiMenuAction } from '@/frontend/utils/ui/uiParts'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiMenuEntryProps {
  action: UiMenuAction
  onClose: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiMenuEntry({ action, onClose }: UiMenuEntryProps): ReactElement {
  const { label, icon, onClick, danger, checked } = action
  return (
    <button
      type="button"
      role={checked === undefined ? 'menuitem' : 'menuitemradio'}
      aria-checked={checked}
      className={uiLooks(
        'flex min-h-48 w-full items-center gap-14 rounded-control px-14 py-10 text-start text-16 [--icon:1.25rem] aria-checked:bg-press aria-checked:font-650',
        danger && 'text-danger',
      )}
      onClick={() => {
        onClose()
        onClick()
      }}
    >
      {icon && <UiIcon name={icon} look={danger ? 'plain' : 'quiet'} />}
      <span className="min-w-0 flex-1">{label}</span>
      {checked && <UiIcon name="check" look={danger ? 'plain' : 'quiet'} />}
    </button>
  )
}
