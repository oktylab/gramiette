import { useEffect, useEffectEvent, useRef } from 'react'
import { navigationLayers } from '@/frontend/services/navigation/NavigationLayers'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useUiLayer(isOpen: boolean, onClose: () => void): void {
  const close = useEffectEvent(onClose)
  const at = useRef<number>(undefined)
  useEffect(() => {
    if (!isOpen) {
      at.current = undefined
      return
    }
    at.current ??= navigationLayers.next()
    return navigationLayers.add(() => close(), at.current)
  }, [isOpen])
}
