'use client'
import type { ReactElement } from 'react'
import { Row, Section, SwipeRow } from '@/components/ui'
import type { Compound } from '@/contracts/supplements'
import { useApp } from '@/page/app/useApp'
import { amountUnitWord } from './amountUnits'
import { blankRow, type LabelRow } from './label'
import { rowMeaning } from './rowMeaning'

interface LabelLinesProps {
  rows: LabelRow[]
  compounds: Compound[]
  onOpen: (row: LabelRow) => void
  onDrop: (row: LabelRow) => void
}

export function LabelLines({ rows, compounds, onOpen, onDrop }: LabelLinesProps): ReactElement {
  const { t, fmt } = useApp()
  return (
    <Section title={t('supplements.perServing')}>
      {rows.map((row) => (
        <SwipeRow key={row.key} onDelete={() => onDrop(row)} deleteLabel={t('supplements.removeRow')}>
          <Row
            title={<span className="clamp">{row.name}</span>}
            subtitle={rowMeaning(row, compounds, t)}
            value={row.amount === null ? '?' : `${fmt.num(row.amount, 2)} ${amountUnitWord(row.unit, t)}`}
            onClick={() => onOpen(row)}
          />
        </SwipeRow>
      ))}
      <Row icon="plus" title={t('supplements.addIngredient')} onClick={() => onOpen(blankRow())} />
    </Section>
  )
}
