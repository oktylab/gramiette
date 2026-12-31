'use client'

import type { ReactElement } from 'react'
import { FoodBarcodeScanner } from '@/frontend/components/foods/scanner/FoodBarcodeScanner'
import { FoodSheet } from '@/frontend/components/foods/sheet/FoodSheet'
import { UiColumns, UiHeader } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useFoodPlace } from '@/frontend/hooks/foods/log/useFoodPlace'
import { goBack } from '@/frontend/services/navigation/navigationGoBack'
import { AddCodeCard } from '@/frontend/features/add/components/scan/AddCodeCard'
import { AddKnownProducts } from '@/frontend/features/add/components/scan/AddKnownProducts'
import { AddNotFound } from '@/frontend/features/add/components/scan/AddNotFound'
import { useAddScan } from '@/frontend/features/add/hooks/useAddScan'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface AddScanScreenProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function AddScanScreen(_props: AddScanScreenProps): ReactElement {
  const { t } = useApp()
  const at = useFoodPlace()
  const { items, state, food, typed, isTyping, rearm, open, type, startTyping, look, next } = useAddScan()
  return (
    <>
      <UiHeader title={t('food.scan')} back={{ label: t('common.back'), to: '/' }} />
      <UiColumns look="even">
        <FoodBarcodeScanner
          isPart
          onDetected={(code, format) => void look(code, format)}
          onClose={() => !isTyping && goBack()}
          onOpenKeys={startTyping}
          isPaused={state.kind === 'looking' || !!food}
          rearm={rearm}
        >
          <AddCodeCard
            typed={typed}
            state={state}
            isTyping={isTyping}
            onChange={type}
            onFind={(code) => void look(code)}
          />
        </FoodBarcodeScanner>
        <AddNotFound state={state} at={at} onRetry={(code) => void look(code)} />
        <AddKnownProducts items={items} typed={typed} onOpen={open} />
      </UiColumns>
      <FoodSheet isOpen={!!food} onClose={next} food={food} date={at.date} meal={at.meal} sourceKind="barcode" />
    </>
  )
}
