'use client'
import type { ReactElement } from 'react'
import { CreateRow, Empty, ErrorBox, Section } from '@/components/ui'
import { stack, type StackItem } from '@/contracts/stack'
import { matches } from '@/domain/matches'
import { useAnswer } from '@/page/api/useAnswer'
import { useApp } from '@/page/app/useApp'
import { localISO } from '@/page/format/days'
import { StackRow } from './StackRow'

interface StackListProps {
  /** what is typed in the field at the top of the page */
  q: string
  /** the one that stands open beside the list */
  chosen: string | null
  onOpen: (supplementId: string) => void
  /** one of them was deleted here */
  onGone: (supplementId: string) => void
  onFind: () => void
}

// The ones a person takes, then the ones put aside.
export function StackList({ q, chosen, onOpen, onGone, onFind }: StackListProps): ReactElement | null {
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

  const found = data.items.filter(({ supplement }) => matches(`${supplement.name} ${supplement.brand ?? ''}`, q))
  const rows = (items: StackItem[]): ReactElement[] =>
    items.map((item) => (
      <StackRow
        key={item.id}
        item={item}
        isChosen={chosen === item.supplementId}
        onOpen={() => onOpen(item.supplementId)}
        onGone={() => onGone(item.supplementId)}
      />
    ))
  const taking = found.filter((item) => item.active)
  const aside = found.filter((item) => !item.active)
  return (
    <>
      {!q && <CreateRow title={t('supplements.find')} onClick={onFind} />}
      {!found.length && <Empty icon="magnifier" title={t('supplements.nothing')} />}
      {taking.length > 0 && <Section>{rows(taking)}</Section>}
      {aside.length > 0 && <Section title={t('supplements.aside')}>{rows(aside)}</Section>}
    </>
  )
}
