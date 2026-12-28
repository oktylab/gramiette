'use client'
import type { ReactElement } from 'react'
import { Sheet } from '@/components/ui'
import { moved, type SavedLayout } from '@/config/cardLayout'
import { progressLayout } from '@/config/progressLayout'
import { useApp } from '@/page/app/useApp'
import { usePrefs } from '@/page/app/usePrefs'
import { EditRow } from './EditRow'

interface EditScreenProps {
  onClose: () => void
}

export function EditScreen({ onClose }: EditScreenProps): ReactElement {
  const { t, user } = useApp()
  const saveUser = usePrefs()
  const { order, hidden, isDefault } = progressLayout(user.settings.stats)

  function save(stats: SavedLayout | null): void {
    void saveUser({ settings: { stats } })
  }

  const reset = !isDefault && (
    <button type="button" className="btn plain xs -me-[12px]" onClick={() => save(null)}>
      {t('progress.edit.reset')}
    </button>
  )
  return (
    <Sheet open onClose={onClose} title={t('progress.edit')} action={reset}>
      {order.map((card, i) => (
        <EditRow
          key={card}
          card={card}
          isFirst={i === 0}
          isLast={i === order.length - 1}
          isShown={!hidden.includes(card)}
          onMove={(by) => save({ order: moved(order, card, by), hidden })}
          onShow={(isShown) =>
            save({ order, hidden: isShown ? hidden.filter((other) => other !== card) : [...hidden, card] })
          }
        />
      ))}
    </Sheet>
  )
}
