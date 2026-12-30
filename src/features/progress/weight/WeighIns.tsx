'use client'
import type { ReactElement } from 'react'
import { Sheet } from '@/components/ui'
import type { Reading } from '@/contracts/readings'
import { ReadingRow } from '@/features/progress/body/ReadingRow'
import { useRemoveReading } from '@/features/progress/body/useRemoveReading'
import { useApp } from '@/page/app/useApp'
import { cap } from '@/page/format/cap'
import { localISO } from '@/page/format/days'

interface WeighInsProps {
  items: Reading[]
  onClose: () => void
}

export function WeighIns({ items, onClose }: WeighInsProps): ReactElement {
  const { t, fmt } = useApp()
  const remove = useRemoveReading()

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
            value={fmt.weight(item.value)}
            onDelete={() => remove(item, fmt.weight(item.value))}
          />
        ))}
      </div>
    </Sheet>
  )
}
