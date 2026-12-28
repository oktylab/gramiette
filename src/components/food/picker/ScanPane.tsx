import type { ReactNode } from 'react'
import { BarcodeScanner } from '@/components/food/scanner/BarcodeScanner'
import type { Food } from '@/contracts/foods'
import { useScannedFood } from './useScannedFood'

export function ScanPane({ onFood }: { onFood: (food: Food) => void }): ReactNode {
  const { find, rearm } = useScannedFood(onFood)
  return <BarcodeScanner onDetected={(code, format) => void find(code, format)} paused={false} rearm={rearm} />
}
