'use client'
import type { ReactElement } from 'react'
import { Sheet } from '@/components/ui'
import { bodyWeights, type Weight } from '@/contracts/bodyWeights'
import { ReadingRow } from '@/features/progress/ReadingRow'
import { ask } from '@/page/api/ask'
import { useChange } from '@/page/api/useChange'
import { useApp } from '@/page/app/useApp'
import { cap } from '@/page/format/cap'
import { localISO } from '@/page/format/days'

interface WeighInsProps {
  items: Weight[]
  onClose: () => void
}

export function WeighIns({ items, onClose }: WeighInsProps): ReactElement {
  const { t, fmt } = useApp()
  const change = useChange()

  function remove({ id, date, weightKg, source, sourceApp }: Weight): void {
    void change({
      changed: bodyWeights,
      work: () => ask(bodyWeights.remove, { params: { id } }),
      done: t('common.deleted'),
      about: fmt.weight(weightKg),
      icon: 'trash',
      undo: () => ask(bodyWeights.save, { body: { date, weightKg, source, sourceApp } }),
    })
  }

  // The weekday helps this year, the year in the others.
  const thisYear = localISO().slice(0, 4)
  const dateText = (date: string): string =>
    cap(
      fmt.date(
        date,
        date.startsWith(thisYear)
          ? { weekday: 'short', day: 'numeric', month: 'short' }
          : { day: 'numeric', month: 'short', year: 'numeric' },
      ),
    )
  return (
    <Sheet open onClose={onClose} title={t('progress.weighIns')} full>
      <div className="sect-b">
        {[...items].reverse().map((item) => (
          <ReadingRow
            key={item.id}
            title={dateText(item.date)}
            reading={item}
            value={fmt.weight(item.weightKg)}
            onDelete={() => remove(item)}
          />
        ))}
      </div>
    </Sheet>
  )
}
