'use client'
import type { ReactElement } from 'react'
import { Menu, RowText, SwipeRow } from '@/components/ui'
import { useApp } from '@/page/app/useApp'

interface ReadingRowProps {
  title: string
  reading: { date: string; sourceApp: string | null }
  value: string
  onDelete: () => void
}

// One weigh-in or measurement, with the app it was read from.
export function ReadingRow({ title, reading, value, onDelete }: ReadingRowProps): ReactElement {
  const { t, fmt } = useApp()
  return (
    <SwipeRow onDelete={onDelete} deleteLabel={t('common.delete')}>
      <div className="lrow">
        <RowText title={title} subtitle={reading.sourceApp} />
        <span className="lrow-v">{value}</span>
        <Menu
          label={fmt.date(reading.date)}
          items={[{ icon: 'trash', label: t('common.delete'), danger: true, onClick: onDelete }]}
        />
      </div>
    </SwipeRow>
  )
}
