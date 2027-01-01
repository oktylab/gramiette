import type { ReactElement } from 'react'
import { UiIcon } from '@/frontend/components/ui'
import { foodAdding } from '@/frontend/services/foods/FoodAdding'
import { SHELL_ADD_LOOK } from '@/frontend/features/shell/config/shellTabs'
import { useApp } from '@/frontend/hooks/app/useApp'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ShellAddButtonProps {
  path: string
  isOn: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ShellAddButton({ path, isOn }: ShellAddButtonProps): ReactElement {
  const { t } = useApp()
  const open = (): void =>
    foodAdding.open({ date: path === '/' ? new URLSearchParams(window.location.search).get('date') : null })
  return (
    <button
      type="button"
      className={SHELL_ADD_LOOK}
      aria-label={t('tab.add')}
      aria-expanded={isOn}
      onClick={isOn ? foodAdding.close : open}
    >
      <UiIcon name="plus" look="adds" />
    </button>
  )
}
