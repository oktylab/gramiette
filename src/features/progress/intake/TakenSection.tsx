'use client'
import type { ReactElement } from 'react'
import { Row, Section } from '@/components/ui'
import type { History } from '@/contracts/history'
import { useApp } from '@/page/app/useApp'

interface TakenSectionProps {
  products: History['supplements']
}

// On how many days each product was taken, the most often taken first.
export function TakenSection({ products }: TakenSectionProps): ReactElement {
  const { t } = useApp()
  const taken = products
    .map(({ name, unit, byDate }) => ({ name, unit, days: Object.keys(byDate).length }))
    .sort((a, b) => b.days - a.days)
  return (
    <Section title={t('progress.supplements')}>
      {taken.map(({ name, unit, days }) => (
        <Row
          key={`${name}|${unit}`}
          title={<span className="clamp">{name}</span>}
          value={t(days === 1 ? 'progress.taken.one' : 'progress.taken', { n: days })}
        />
      ))}
    </Section>
  )
}
