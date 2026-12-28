'use client'
import { type ReactElement, useState } from 'react'
import { BarcodeScanner, foodItem, isForPrepared, type SheetFood, useItems } from '@/components/food'
import { Header } from '@/components/ui'
import type { Food } from '@/contracts/foods'
import { lineFromItem } from '@/features/food/lines/lineFrom'
import { LineList } from '@/features/food/lines/LineList'
import { Tray } from '@/features/food/lines/Tray'
import { useLines } from '@/features/food/lines/useLines'
import { FoodSheet } from '@/features/food/sheet/FoodSheet'
import { withLast } from '@/features/food/sheet/withLast'
import { useWhere } from '@/features/food/useWhere'
import { useApp } from '@/page/app/useApp'
import { CodeForm } from './CodeForm'
import { ScanOutcome } from './ScanOutcome'
import { useBarcode } from './useBarcode'

// One food opens its sheet. "Several" keeps the camera on and collects them in a list that is logged at once; a
// food with values for the prepared product still opens, as only its sheet asks about them.
export function ScanScreen(): ReactElement {
  const { t } = useApp()
  const [at, setAt] = useWhere()
  const items = useItems()
  const list = useLines()
  const [isSeveral, setSeveral] = useState(false)
  const [food, setFood] = useState<SheetFood | null>(null)
  const [typed, setTyped] = useState('')
  const [rearm, setRearm] = useState(0)
  const { state, look, reset } = useBarcode(take)
  const isLooking = state.kind === 'looking'
  const hasLines = isSeveral && list.lines.length > 0

  function take(found: Food): void {
    setTyped('')
    if (!isSeveral || isForPrepared(found)) return setFood(withLast(found, items))
    const item = foodItem(found)
    list.add(lineFromItem(item, items.facts(item), { key: `food${found.id}`, foundBy: 'barcode' }, t))
  }
  function scanAgain(): void {
    reset()
    setRearm((count) => count + 1)
  }
  function switchSeveral(): void {
    setSeveral(!isSeveral)
    list.clear()
  }

  const severalButton = (
    <button type="button" className={isSeveral ? 'chip on' : 'chip'} aria-pressed={isSeveral} onClick={switchSeveral}>
      {t('food.several.short')}
    </button>
  )
  return (
    <>
      <Header title={t('food.scan')} back={{ label: t('food.back'), to: '/' }} right={severalButton} />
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
          {hasLines && <LineList list={list} date={at.date} />}
        </div>
      </div>
      {hasLines && (
        <Tray
          list={list}
          at={at}
          onAt={setAt}
          onDone={() => {
            list.clear()
            scanAgain()
          }}
        />
      )}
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
