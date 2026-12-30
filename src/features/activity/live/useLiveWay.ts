import { useMemo } from 'react'
import { useMotion } from '@/components/activity/motion/useMotion'
import { drawnLive } from '@/features/activity/going/drawnLive'
import type { GoingWay } from '@/features/activity/going/GoingWay'
import type { Going } from './useGoing'

// What the places of the phone come to so far, and how it is drawn.
export function useLiveWay({
  item,
  isPaused,
  pause,
  resume,
}: Omit<Going, 'isFinishing' | 'finish' | 'discard'>): GoingWay {
  const { motion, live, fixes, way } = useMotion(item)
  const drawn = useMemo(() => drawnLive(fixes, way, isPaused), [fixes, way, isPaused])
  return { motion, live, kind: way.kind ?? 'foot', date: item.date, isPaused, pause, resume, ...drawn }
}
