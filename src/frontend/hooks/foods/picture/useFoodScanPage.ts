import { useFoodCamera } from './useFoodCamera'
import { openPage } from '@/frontend/services/navigation/navigationOpenPage'
import { hasPlugin } from '@/frontend/services/phone/phoneBridge'
import { type FoodWhere, scanAddress } from '@/frontend/utils/foods/foodEntry'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useFoodScanPage(at?: FoodWhere): () => Promise<void> {
  const take = useFoodCamera(true)
  return async () => {
    if (!hasPlugin('BarcodeScanner')) return openPage(scanAddress(at))
    const scanned = await take()
    if (scanned) openPage(scanAddress(at, scanned))
  }
}
