import { useEffect, useRef } from 'react'
import { MEALS } from '@/shared/config/settings/meals'
import { useAppQuery } from '@/frontend/hooks/app/useAppQuery'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'
import { setAddress } from '@/frontend/services/navigation/navigationOpenPage'
import { useTodayWater } from './useTodayWater'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useTodayWaterShortcut(): void {
  const ml = Number(useAppQuery().get('water')) || 0
  const pour = useTodayWater(clockCalendar.localISO())
  const isPoured = useRef(false)
  useEffect(() => {
    if (ml <= 0 || ml > MEALS.glassSmall.max || isPoured.current) return
    isPoured.current = true
    setAddress('/')
    void pour(ml)
  }, [ml, pour])
}
