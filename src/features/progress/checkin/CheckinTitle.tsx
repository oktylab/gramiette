'use client'
import { useEnergy } from '@/components/energy/useEnergy'
import { useApp } from '@/page/app/useApp'
import { verdictTitle } from './verdict'

export function CheckinTitle(): string {
  const { t } = useApp()
  const energy = useEnergy()
  return energy.ready ? verdictTitle(energy, t) : t('progress.checkin.open')
}
