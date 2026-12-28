'use client'
import { useRouter } from 'next/navigation'
import type { ReactElement } from 'react'
import { Empty, ErrorBox, Row } from '@/components/ui'
import { supplements } from '@/contracts/supplements'
import { useAnswer } from '@/page/api/useAnswer'
import { useApp } from '@/page/app/useApp'
import { FoundRows } from './FoundRows'
import type { UsLabels } from './useUsLabels'

const MOST_FOUND = 30
// The label database refuses a single letter.
const LEAST_LETTERS = 2

interface FoundSupplementsProps {
  words: string
  usLabels: UsLabels
  onPick: (supplementId: string) => void
}

export function FoundSupplements({ words, usLabels, onPick }: FoundSupplementsProps): ReactElement {
  const { t } = useApp()
  const router = useRouter()
  const { data, error, reload } = useAnswer(supplements.list, { query: { q: words, pageSize: MOST_FOUND } })
  const { found, isBusy, search, take } = usLabels
  const hasNothing = (found ?? data?.items)?.length === 0
  return (
    <>
      {error && !data && <ErrorBox error={error} onRetry={() => void reload()} t={t} />}
      <FoundRows
        items={data?.items.map(({ id, name, brand }) => ({ id, name, about: brand ?? undefined }))}
        onPick={onPick}
      />
      <FoundRows
        items={found?.map(({ id, name, brand, offMarket }) => ({
          id,
          name,
          about: [brand, offMarket && t('supplements.offMarket')].filter(Boolean).join(', '),
        }))}
        onPick={(labelId) => void take(labelId)}
      />
      {hasNothing && words && <Empty icon="magnifier" title={t('supplements.nothing')} />}
      <div className="sect-b">
        {words.length >= LEAST_LETTERS && !found && (
          <Row
            icon="globe"
            title={t(isBusy ? 'supplements.searching' : 'supplements.searchUs')}
            onClick={() => !isBusy && void search()}
          />
        )}
        <Row icon="plus" title={t('supplements.fromLabel')} chevron onClick={() => router.push('/supplements/new')} />
      </div>
    </>
  )
}
