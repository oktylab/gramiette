'use client'
import type { ReactElement } from 'react'
import { Icon, Row } from '@/components/ui'
import type { StackItem } from '@/contracts/stack'
import { doseText } from '@/features/supplements/doseText'
import { whenText } from '@/features/supplements/schedule/whenText'
import { useApp } from '@/page/app/useApp'

interface StackRowProps {
  item: StackItem
  isChosen: boolean
  onOpen: () => void
}

export function StackRow({ item, isChosen, onOpen }: StackRowProps): ReactElement {
  const { t, fmt } = useApp()
  const { supplement, schedule, favourite } = item
  return (
    <div className={isChosen ? 'lib-row lib-chosen' : 'lib-row'}>
      <Row
        title={<span className="clamp">{supplement.name}</span>}
        subtitle={`${doseText(supplement, schedule?.servings ?? 1, t, fmt)}, ${whenText(schedule, t, fmt)}`}
        value={favourite ? <Icon name="starFill" label={t('supplements.starred')} /> : undefined}
        chevron
        onClick={onOpen}
      />
    </div>
  )
}
