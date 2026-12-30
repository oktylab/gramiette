'use client'
import type { ReactElement } from 'react'
import { LeastText } from '@/components/nutrients/LeastText'
import { RowText } from '@/components/ui'
import { periodName } from '@/features/progress/amounts/periodName'
import { useApp } from '@/page/app/useApp'
import type { Average } from './average'

interface AverageListProps {
  averages: Average[]
}

export function AverageList({ averages }: AverageListProps): ReactElement {
  const { t, fmt } = useApp()
  return (
    <div className="sect-b">
      {[...averages].reverse().map((average) => (
        <div key={average.period} className="lrow">
          <RowText
            title={periodName(average.period, t, fmt)}
            subtitle={t('progress.days', { n: average.loggedDays, of: average.days })}
          />
          <span className="lrow-v">
            {average.average.energy !== undefined && (
              <LeastText text={fmt.energy(average.average.energy)} isLeast={average.incompleteDays > 0} />
            )}
          </span>
        </div>
      ))}
    </div>
  )
}
