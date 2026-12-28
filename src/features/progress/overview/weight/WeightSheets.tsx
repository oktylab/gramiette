'use client'
import type { ReactElement } from 'react'
import { WeighSheet } from '@/components/body/WeighSheet'
import { ChartTable, type TableData } from '@/components/charts'
import { Sheet } from '@/components/ui'
import type { Weight } from '@/contracts/bodyWeights'
import { useApp } from '@/page/app/useApp'
import { WeighIns } from './WeighIns'

export type WeightSheet = 'log' | 'all' | 'table'

interface WeightSheetsProps {
  open: WeightSheet | null
  /** the oldest first */
  items: Weight[]
  table: TableData
  onClose: () => void
}

export function WeightSheets({ open, items, table, onClose }: WeightSheetsProps): ReactElement {
  const { t } = useApp()
  return (
    <>
      {open === 'log' && <WeighSheet lastKg={items.at(-1)?.weightKg ?? null} onClose={onClose} />}
      {open === 'all' && <WeighIns items={items} onClose={onClose} />}
      <Sheet open={open === 'table'} onClose={onClose} title={t('progress.weight')} full>
        <ChartTable {...table} caption={t('progress.weight')} />
      </Sheet>
    </>
  )
}
