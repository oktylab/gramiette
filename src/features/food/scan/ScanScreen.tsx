'use client'
import { useRouter } from 'next/navigation'
import type { ReactElement } from 'react'
import { BarcodeScanner } from '@/components/food'
import { Header } from '@/components/ui'
import { FoodSheet } from '@/features/food/sheet/FoodSheet'
import { useWhere } from '@/features/food/useWhere'
import { useApp } from '@/page/app/useApp'
import { goBack } from '@/page/gestures/pages/goBack'
import { CodeCard } from './CodeCard'
import { KnownProducts } from './KnownProducts'
import { NotFound } from './NotFound'
import { useScan } from './useScan'

// One page for the whole way: the camera or the digits, looking it up, and what to do when nothing is found. A food that
// was found opens its sheet, and once it is logged the scan is done.
export function ScanScreen(): ReactElement {
  const { t } = useApp()
  const router = useRouter()
  const at = useWhere()
  const { items, state, food, typed, isTyping, rearm, open, type, startTyping, look, next } = useScan()
  return (
    <>
      <Header title={t('food.scan')} back={{ label: t('food.back'), to: '/' }} />
      <div className="cols even fscan">
        <BarcodeScanner
          isPart
          onDetected={(code, format) => void look(code, format)}
          onClose={() => !isTyping && goBack(router)}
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
