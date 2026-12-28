'use client'
import type { ReactElement } from 'react'
import { Icon, Row } from '@/components/ui'
import { useApp } from '@/page/app/useApp'

// Without looking for a food: only its numbers.
export function QuickRow({ onQuick }: { onQuick: () => void }): ReactElement {
  const { t } = useApp()
  return (
    <Row title={t('food.quickEntry')} onClick={onQuick}>
      <span className="fadd-bolt">
        <Icon name="bolt" />
      </span>
    </Row>
  )
}
