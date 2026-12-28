'use client'
import type { ReactElement } from 'react'
import { Icon, Menu } from '@/components/ui'
import type { StackItem } from '@/contracts/stack'
import { doseText } from '@/features/supplements/doseText'
import { whenText } from '@/features/supplements/schedule/whenText'
import { useItemEntries } from '@/features/supplements/useItemEntries'
import { useApp } from '@/page/app/useApp'

interface StackRowProps {
  item: StackItem
  isChosen: boolean
  onOpen: () => void
  onGone: () => void
}

export function StackRow({ item, isChosen, onOpen, onGone }: StackRowProps): ReactElement {
  const { t, fmt } = useApp()
  const entries = useItemEntries()
  const { supplement, schedule, favourite } = item
  return (
    <div className={`frow${isChosen ? ' lib-chosen' : ''}`}>
      <button type="button" className="frow-b" onClick={onOpen}>
        <span className="lrow-m">
          <span className="lrow-t clamp">{supplement.name}</span>
          <span className="lrow-s">
            {doseText(supplement, schedule?.servings ?? 1, t, fmt)}, {whenText(schedule, t, fmt)}
          </span>
        </span>
        {favourite && <Icon name="starFill" label={t('supplements.starred')} />}
      </button>
      <Menu
        items={[entries.star(item), entries.pause(item), entries.remove(item), entries.deleteOwn(supplement, onGone)]}
        label={t('supplements.more')}
      />
    </div>
  )
}
