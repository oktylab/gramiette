'use client'
import type { ReactElement } from 'react'
import { Segmented } from '@/components/ui'
import { useApp } from '@/page/app/useApp'

type PeriodId = '7' | '30' | '90' | '365' | 'all' | 'goal' | 'own'

interface PeriodsProps<P extends PeriodId> {
  value: P
  options: readonly P[]
  onChange: (period: P) => void
}

export function Periods<P extends PeriodId>({ value, options, onChange }: PeriodsProps<P>): ReactElement {
  const { t } = useApp()
  return (
    <div className="periods">
      <Segmented
        label={t('progress.period')}
        value={value}
        onChange={onChange}
        options={options.map((period) => ({
          value: period,
          label: (
            <>
              <span aria-hidden="true">{t(`progress.short.${period}`)}</span>
              <span className="sr-only">{t(`progress.period.${period}`)}</span>
            </>
          ),
        }))}
      />
    </div>
  )
}
