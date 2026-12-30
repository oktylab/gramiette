import type { ReactElement } from 'react'
import { BarcodeScanner } from '@/components/food/scanner/BarcodeScanner'
import type { Food } from '@/contracts/foods'
import { useScannedFood } from './useScannedFood'

interface ScanPaneProps {
  onFood: (food: Food) => void
  onClose: () => void
}

export function ScanPane({ onFood, onClose }: ScanPaneProps): ReactElement {
  const { find, rearm } = useScannedFood(onFood)
  return (
    <BarcodeScanner
      onClose={onClose}
      onDetected={(code, format) => void find(code, format)}
      paused={false}
      rearm={rearm}
    />
  )
}
