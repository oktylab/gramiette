'use client'
import type { ReactElement } from 'react'
import { Icon, Switch } from '@/components/ui'
import type { ProgressCard } from '@/config/progressLayout'
import { useApp } from '@/page/app/useApp'

interface EditRowProps {
  card: ProgressCard
  isFirst: boolean
  isLast: boolean
  isShown: boolean
  onMove: (by: -1 | 1) => void
  onShow: (isShown: boolean) => void
}

export function EditRow({ card, isFirst, isLast, isShown, onMove, onShow }: EditRowProps): ReactElement {
  const { t } = useApp()
  const name = t(`progress.link.${card}`)
  return (
    <div className="edit-r">
      <button
        type="button"
        className="iconbtn sm"
        disabled={isFirst}
        aria-label={t('progress.edit.up.aria', { name })}
        onClick={() => onMove(-1)}
      >
        <Icon name="arrowUp" />
      </button>
      <button
        type="button"
        className="iconbtn sm"
        disabled={isLast}
        aria-label={t('progress.edit.down.aria', { name })}
        onClick={() => onMove(1)}
      >
        <Icon name="arrowDown" />
      </button>
      {/* beside two arrows and a switch the longest name needs a shorter one */}
      <span className="min-w-0 flex-1">{card === 'intake' ? t('progress.intake.short') : name}</span>
      <Switch checked={isShown} label={name} onChange={onShow} />
    </div>
  )
}
