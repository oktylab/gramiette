'use client'
import type { ReactElement } from 'react'
import { BarcodeScanner } from '@/components/food/scanner/BarcodeScanner'
import { useWhere } from '@/components/food/log/useWhere'
import { FoodSheet } from '@/components/food/sheet/FoodSheet'
import { Header } from '@/components/ui'
import { CodeCard } from '@/features/add/scan/CodeCard'
import { KnownProducts } from '@/features/add/scan/KnownProducts'
import { NotFound } from '@/features/add/scan/NotFound'
import { useScan } from '@/features/add/scan/useScan'
import { useApp } from '@/page/app/useApp'
import { goBack } from '@/page/gestures/pages/goBack'

export function ScanScreen(): ReactElement {
  const { t } = useApp()
  const at = useWhere()
  const { items, state, food, typed, isTyping, rearm, open, type, startTyping, look, next } = useScan()
  return (
    <>
      <Header title={t('food.scan')} back={{ label: t('food.back'), to: '/' }} />
      <div className="cols even fscan">
        <BarcodeScanner
          isPart
          onDetected={(code, format) => void look(code, format)}
          onClose={() => !isTyping && goBack()}
          onType={startTyping}
          paused={state.kind === 'looking' || !!food}
          rearm={rearm}
        >
          <CodeCard typed={typed} state={state} isTyping={isTyping} onType={type} onFind={(code) => void look(code)} />
        </BarcodeScanner>
        <NotFound state={state} at={at} onRetry={(code) => void look(code)} />
        <KnownProducts items={items} typed={typed} onOpen={open} />
      </div>
      <FoodSheet open={!!food} onClose={next} food={food} date={at.date} meal={at.meal} sourceKind="barcode" />
    </>
  )
}
