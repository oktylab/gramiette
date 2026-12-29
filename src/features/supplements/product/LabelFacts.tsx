'use client'
import type { ReactElement } from 'react'
import { Info, Row } from '@/components/ui'
import { nutrients } from '@/contracts/nutrients'
import { amountUnitWord } from '@/features/supplements/label/amountUnits'
import { useAnswer } from '@/page/api/useAnswer'
import { useApp } from '@/page/app/useApp'
import { type LabelLine, lineFact } from './lineFact'

interface LabelFactsProps {
  lines: LabelLine[]
  servings: number
  /** whose needs the shares are of: the person's on that day */
  date: string
}

export function LabelFacts({ lines, servings, date }: LabelFactsProps): ReactElement | null {
  const { t, fmt } = useApp()
  const needs = useAnswer(nutrients.needs, { query: { date } }).data?.needs ?? {}
  if (!lines.length) return null
  const firstForm = lines.find((line) => line.amountBasis === 'compound')
  const explained = (name: string): ReactElement => (
    <span className="flex items-center gap-2">
      <span className="clamp min-w-0">{name}</span>
      <Info title={t('supplements.chemicalForm')} wiki="vitamins-and-minerals-in-a-deficit">
        {t('supplements.chemicalForm.info')}
      </Info>
    </span>
  )
  return (
    <div className="sect-b">
      {lines.map((line, index) => (
        <Row
          key={index}
          title={line === firstForm ? explained(line.name) : <span className="clamp">{line.name}</span>}
          subtitle={lineFact(line, servings, needs, { t, fmt })}
          value={
            line.amount !== null && line.unit
              ? `${fmt.num(line.amount * servings, 2)} ${amountUnitWord(line.unit, t)}`
              : '?'
          }
        />
      ))}
    </div>
  )
}
