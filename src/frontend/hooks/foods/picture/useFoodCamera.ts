import { useRef } from 'react'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { FoodScanned } from '@/frontend/schemas/foods/foodScanned'
import { phoneHaptics } from '@/frontend/services/phone/PhoneHaptics'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useFoodCamera(canType: boolean): () => Promise<FoodScanned | null> {
  const { t } = useApp()
  const isOpen = useRef(false)
  return async () => {
    if (isOpen.current) return null
    isOpen.current = true
    const { scanCancelled, scanNative } = await import('@/frontend/services/phone/phoneScanner')
    const labels = { light: t('food.camera.light'), turn: t('food.camera.turn') }
    try {
      const found = await scanNative(canType ? { ...labels, type: t('food.typeCode') } : labels)
      if (found && found !== 'type') phoneHaptics.feel('done')
      return found
    } catch (error) {
      return scanCancelled(error) ? null : 'denied'
    } finally {
      isOpen.current = false
    }
  }
}
