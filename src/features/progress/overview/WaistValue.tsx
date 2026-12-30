'use client'
import { useMeasurements } from '@/features/progress/body/useMeasurements'
import { useApp } from '@/page/app/useApp'

export function WaistValue(): string | null {
  const { t } = useApp()
  const { latest, text } = useMeasurements()
  const waist = latest('waist')
  return waist ? `${t('progress.kind.waist')} ${text('waist', waist.value)}` : null
}
