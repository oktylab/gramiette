import { useEffect, useRef } from 'react'
import { localISO } from '@/page/format/days'
import { setAddress } from '@/page/address/address'
import { useWater } from './useWater'
import { MAX_GLASS_ML } from './useWaterShortcut.const'
import { useQuery } from '@/page/address/useQuery'

// The shortcut on the home screen opens /?water=250: one glass, once.
export function useWaterShortcut(): void {
  const ml = Number(useQuery().get('water')) || 0
  const pour = useWater(localISO())
  const isPoured = useRef(false)

  useEffect(() => {
    if (ml <= 0 || ml > MAX_GLASS_ML || isPoured.current) return
    isPoured.current = true
    setAddress('/')
    void pour(ml)
  }, [ml, pour])
}
