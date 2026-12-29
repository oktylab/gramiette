'use client'
import type { ReactElement } from 'react'
import { CreateRow, Empty, ErrorBox, Section } from '@/components/ui'
import { stack, type StackItem } from '@/contracts/stack'
import { useAnswer } from '@/page/api/useAnswer'
import { useApp } from '@/page/app/useApp'
import { localISO } from '@/page/format/days'
import { StackRow } from './StackRow'

interface StackListProps {
  /** the one that stands open beside the list */
  chosen: string | null
  onOpen: (supplementId: string) => void
  onFind: () => void
}

// The ones a person takes, then the ones put aside.
export function StackList({ chosen, onOpen, onFind }: StackListProps): ReactElement | null {
  const { t } = useApp()
  const { data, error, reload } = useAnswer(stack.list, { query: { date: localISO() } })
  if (!data) return error && <ErrorBox error={error} onRetry={() => void reload()} t={t} />
  if (!data.items.length) {
    const find = (
      <button type="button" className="btn primary" onClick={onFind}>
        {t('supplements.find')}
      </button>
    )
    return <Empty icon="pill" title={t('supplements.none')} action={find} />
  }

  const rows = (items: StackItem[]): ReactElement[] =>
    items.map((item) => (
      <StackRow
        key={item.id}
        item={item}
        isChosen={chosen === item.supplementId}
        onOpen={() => onOpen(item.supplementId)}
      />
    ))
  const taking = data.items.filter((item) => item.active)
  const aside = data.items.filter((item) => !item.active)
  return (
    <>
      <CreateRow title={t('supplements.find')} onClick={onFind} />
      {taking.length > 0 && <Section>{rows(taking)}</Section>}
      {aside.length > 0 && <Section title={t('supplements.aside')}>{rows(aside)}</Section>}
    </>
  )
}
