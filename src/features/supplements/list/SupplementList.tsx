'use client'
import { type ReactElement, useState } from 'react'
import { Header } from '@/components/ui'
import { FindSheet } from '@/features/supplements/find/FindSheet'
import { ProductPane } from '@/features/supplements/product/ProductPane'
import { useApp } from '@/page/app/useApp'
import { usePane } from '@/page/gestures/usePane'
import { StackList } from './StackList'

export function SupplementList(): ReactElement {
  const { t } = useApp()
  const [isFinding, setFinding] = useState(false)
  const pane = usePane((id) => `/supplements?product=${id}`)
  function pick(id: string): void {
    setFinding(false)
    pane.open(id)
  }
  return (
    <>
      <Header title={t('supplements.title')} back={{ label: t('common.back'), to: '/you' }} />
      <div className={pane.id ? 'lib-split' : undefined}>
        <div className="min-w-0">
          <StackList chosen={pane.id} onOpen={pane.open} onFind={() => setFinding(true)} />
        </div>
        {pane.id && (
          <div className="lib-pane">
            <ProductPane key={pane.id} id={pane.id} onGone={pane.close} />
          </div>
        )}
      </div>
      <FindSheet open={isFinding} onClose={() => setFinding(false)} onPick={pick} />
    </>
  )
}
