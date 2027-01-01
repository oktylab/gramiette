'use client'

import type { ReactElement } from 'react'
import type { BarcodeFormat } from '@/shared/enums/barcode'
import { AddNativeScanner } from '@/frontend/features/add/components/scan/AddNativeScanner'
import { FoodWebScanner } from '@/frontend/components/foods/scanner/FoodWebScanner'
import { FoodSheet } from '@/frontend/components/foods/sheet/FoodSheet'
import { UiColumns, UiHeader } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useFoodPlace } from '@/frontend/hooks/foods/log/useFoodPlace'
import { usePhonePlugin } from '@/frontend/hooks/phone/usePhonePlugin'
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
  const hasPhoneCamera = usePhonePlugin('BarcodeScanner')
  const { items, state, food, typed, isTyping, isDenied, rearm, open, type, startTyping, look, next } = useAddScan()
  const card = (
    <AddCodeCard typed={typed} state={state} isTyping={isTyping} onChange={type} onFind={(code) => void look(code)} />
  )
  const scanner = {
    onDetected: (code: string, format: BarcodeFormat) => void look(code, format),
    isPaused: state.kind === 'looking' || !!food,
  }
  return (
    <>
      <UiHeader title={t('food.scan')} back={{ label: t('common.back'), to: '/' }} />
      <UiColumns look="even">
        {hasPhoneCamera ? (
          <AddNativeScanner {...scanner} isDenied={isDenied} onOpenKeys={startTyping}>
            {card}
          </AddNativeScanner>
        ) : (
          <FoodWebScanner {...scanner} look="page" rearm={rearm}>
            {card}
          </FoodWebScanner>
        )}
        <AddNotFound state={state} at={at} onRetry={(code) => void look(code)} />
        <AddKnownProducts items={items} typed={typed} onOpen={open} />
      </UiColumns>
      <FoodSheet isOpen={!!food} onClose={next} food={food} date={at.date} meal={at.meal} sourceKind="barcode" />
    </>
  )
}
