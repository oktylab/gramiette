'use client'
import type { ReactElement } from 'react'
import { Icon, RowText } from '@/components/ui'
import { useApp } from '@/page/app/useApp'

// Without looking for a food: only its numbers.
export function QuickRow({ onQuick }: { onQuick: () => void }): ReactElement {
  const { t } = useApp()
  return (
    <button type="button" className="lrow tap fadd-new" onClick={onQuick}>
      <span className="fpic">
        <Icon name="bolt" className="solid" />
      </span>
      <RowText title={t('food.quickEntry')} />
    </button>
  )
}
