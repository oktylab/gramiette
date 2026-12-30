'use client'
import type { ReactElement } from 'react'
import { useReadyEnergy } from '@/features/progress/energy/useReadyEnergy'
import { CheckinView } from './CheckinView'

export function Checkin(): ReactElement | null {
  const energy = useReadyEnergy()
  return energy && <CheckinView energy={energy} />
}
