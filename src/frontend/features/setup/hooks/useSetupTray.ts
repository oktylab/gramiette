import { type RefObject, useEffect, useRef } from 'react'
import type { SetupTrayMotion } from '@/frontend/features/setup/services/SetupTrayMotion'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useSetupTray(): RefObject<HTMLDivElement | null> {
  const world = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let motion: SetupTrayMotion | null = null
    let isLeft = false
    const begin = async (): Promise<void> => {
      const { SetupTrayMotion: Motion } = await import('@/frontend/features/setup/services/SetupTrayMotion')
      if (isLeft || !world.current) return
      motion = new Motion(world.current)
      motion.start()
    }
    begin().catch(() => undefined)
    return () => {
      isLeft = true
      motion?.stop()
    }
  }, [])
  return world
}
