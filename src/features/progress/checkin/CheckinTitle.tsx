'use client'
import { useEnergy } from '@/features/progress/data/useEnergy'
import { verdictTitle } from '@/features/progress/verdict'
import { useApp } from '@/page/app/useApp'

export function CheckinTitle(): string {
  const { t } = useApp()
  const energy = useEnergy()
  return energy.ready ? verdictTitle(energy, t) : t('progress.checkin.open')
}
