import { useEffect, useRef } from 'react'
import { setAddress } from '@/page/address/openPage'
import { useQuery } from '@/page/address/useQuery'
import { localISO } from '@/page/format/days'
import { useWater } from './useWater'

const MAX_GLASS_ML = 2000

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
