'use client'
import { type ReactElement, useState } from 'react'
import { BarcodeScanner, type SheetFood, useItems } from '@/components/food'
import { Header } from '@/components/ui'
import type { Food } from '@/contracts/foods'
import { FoodSheet } from '@/features/food/sheet/FoodSheet'
import { withLast } from '@/features/food/sheet/amount/withLast'
import { useWhere } from '@/features/food/useWhere'
import { useApp } from '@/page/app/useApp'
import { CodeForm } from './CodeForm'
import { ScanOutcome } from './ScanOutcome'
import { useBarcode } from './useBarcode'

// A food that was found opens its sheet, and once it is logged the scan is done.
export function ScanScreen(): ReactElement {
  const { t } = useApp()
  const [at] = useWhere()
  const items = useItems()
  const [food, setFood] = useState<SheetFood | null>(null)
  const [typed, setTyped] = useState('')
  const [rearm, setRearm] = useState(0)
  const { state, look, reset } = useBarcode(take)
  const isLooking = state.kind === 'looking'

  function take(found: Food): void {
    setTyped('')
    setFood(withLast(found, items))
  }
  function scanAgain(): void {
    reset()
    setRearm((count) => count + 1)
  }

  return (
    <>
      <Header title={t('food.scan')} back={{ label: t('food.back'), to: '/' }} />
      <div className="cols">
        <div className="col">
          <BarcodeScanner
            onDetected={(code, format) => void look(code, format)}
            paused={isLooking || !!food || state.kind === 'missing'}
            rearm={rearm}
          >
            {isLooking && <span className="num">{state.code}</span>}
          </BarcodeScanner>
        </div>
        <div className="col">
          <CodeForm code={typed} onChange={setTyped} isBusy={isLooking} onFind={() => void look(typed)} />
          <ScanOutcome state={state} at={at} onAgain={scanAgain} onRetry={(code) => void look(code)} />
        </div>
      </div>
      <FoodSheet
        open={!!food}
        onClose={() => {
          setFood(null)
          scanAgain()
        }}
        food={food}
        date={at.date}
        meal={at.meal}
        sourceKind="barcode"
      />
    </>
  )
}
