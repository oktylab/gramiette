'use client'
import type { ReactElement } from 'react'
import { Info, Segmented } from '@/components/ui'
import { useApp } from '@/page/app/useApp'

// Days. A single one only when the screen was opened for a day.
export type Range = '1' | '7' | '30'

interface NutrientsControlsProps {
  day: string | null
  range: Range
  onRange: (range: Range) => void
}

export function NutrientsControls({ day, range, onRange }: NutrientsControlsProps): ReactElement {
  const { t, fmt } = useApp()
  const single = day ? [{ value: '1' as const, label: fmt.date(day, { day: 'numeric', month: 'short' }) }] : []
  return (
    <div className="ctl mb-4">
      <Segmented<Range>
        label={t('progress.period')}
        value={range}
        onChange={onRange}
        options={[
          ...single,
          { value: '7', label: t('progress.last.7') },
          { value: '30', label: t('progress.last.30') },
        ]}
      />
      <Info title={t('progress.link.nutrients')} wiki="how-to-read-your-micronutrients" more={t('wiki.readMore')}>
        {t('progress.nutr.info')}
      </Info>
    </div>
  )
}
