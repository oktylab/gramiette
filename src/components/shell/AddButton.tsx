import type { ReactElement } from 'react'
import { Icon } from '@/components/ui'
import { addFood } from '@/page/app/add/addFood'
import { useApp } from '@/page/app/useApp'

interface AddButtonProps {
  path: string
  /** its sheet is open, and a tap closes it */
  isOn: boolean
}

export function AddButton({ path, isOn }: AddButtonProps): ReactElement {
  const { t } = useApp()
  // On Today it adds to the day that is shown, which only the address knows.
  const open = (): void =>
    addFood.open({ date: path === '/' ? new URLSearchParams(window.location.search).get('date') : null })
  return (
    <button
      type="button"
      className={isOn ? 'add-dot on' : 'add-dot'}
      aria-label={t('tab.add')}
      aria-expanded={isOn}
      onClick={isOn ? addFood.close : open}
    >
      <Icon name="plus" />
    </button>
  )
}
