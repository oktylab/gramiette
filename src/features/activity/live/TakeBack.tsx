import type { ReactElement } from 'react'
import { Icon } from '@/components/ui'
import { useApp } from '@/page/app/useApp'

// Takes the last thing back that was counted. Always in the same corner, and only while there is one.
export function TakeBack({ onBack }: { onBack: () => void }): ReactElement {
  const { t } = useApp()
  return (
    <button type="button" className="iconbtn act-corner" aria-label={t('common.undo')} onClick={onBack}>
      <Icon name="undo" />
    </button>
  )
}
