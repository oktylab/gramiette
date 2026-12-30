import { useState } from 'react'
import { energy, type EnergyState } from '@/contracts/energy'
import { useData } from '@/page/api/useData'
import { localISO } from '@/page/format/days'

export function useEnergyToday(): EnergyState {
  const [date] = useState(() => localISO())
  return useData(energy.get, { query: { date } })
}
