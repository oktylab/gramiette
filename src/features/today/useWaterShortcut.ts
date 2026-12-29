import { useSearchParams } from 'next/navigation'
import { useEffect, useRef } from 'react'
import { localISO } from '@/page/format/days'
import { setAddress } from '@/page/gestures/pages/address'
import { useWater } from './useWater'

// More than this in one glass is a typing mistake.
const MAX_GLASS_ML = 2000

// The shortcut on the home screen opens /?water=250: one glass, once.
export function useWaterShortcut(): void {
  const ml = Number(useSearchParams().get('water')) || 0
  const pour = useWater(localISO())
  const isPoured = useRef(false)

  useEffect(() => {
    if (ml <= 0 || ml > MAX_GLASS_ML || isPoured.current) return
    isPoured.current = true
    setAddress('/')
    void pour(ml)
  }, [ml, pour])
}
