'use client'
import type { ReactElement } from 'react'
import type { Where } from '@/components/food'
import { Icon, Row, RowText } from '@/components/ui'
import type { Supplement } from '@/contracts/supplements'
import { whereQuery } from '@/features/food/whereQuery'
import { useApp } from '@/page/app/useApp'

interface MissingProductProps {
  code: string
  /** a supplement with this code */
  supplement: Supplement | null
  isOffline: boolean
  at: Where
  onClose: () => void
  onRetry: () => void
}

export function MissingProduct(props: MissingProductProps): ReactElement {
  const { code, supplement, isOffline, at, onClose, onRetry } = props
  const { t } = useApp()
  const where = whereQuery(at)
  return (
    <section className="sect-b" role="status">
      <div className="lrow">
        <RowText
          title={<b className="font-semibold">{t(isOffline ? 'food.noConnection' : 'food.notInDatabase')}</b>}
          subtitle={<span className="num">{code}</span>}
        />
        <button type="button" className="iconbtn bare" aria-label={t('food.close')} onClick={onClose}>
          <Icon name="xmark" />
        </button>
      </div>
      {supplement && (
        <Row
          icon="pill"
          title={<span className="clamp">{supplement.name}</span>}
          href={`/supplements?product=${supplement.id}&date=${at.date}`}
          chevron
        />
      )}
      {isOffline && <Row icon="arrowsCycle" title={t('food.retry')} onClick={onRetry} />}
      <Row icon="plus" title={t('food.create')} href={`/contribute?barcode=${code}&${where}`} chevron />
      <Row icon="magnifier" title={t('food.byName')} href={`/add?${where}`} chevron />
    </section>
  )
}
