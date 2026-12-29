import { useEnergyToday } from '@/features/you/useEnergyToday'
import { useApp } from '@/page/app/useApp'
import type { Person } from '@/rules/energy/burn'
import { personOf } from '@/rules/energy/person'

// The person the engine reckons with, null until it answers. Its own resting energy goes in, so that a level here and "How
// it adds up" are one sum.
export function useActivityPerson(): Person | null {
  const { user } = useApp()
  const { data } = useEnergyToday()
  if (!data?.ready) return null
  const { person } = personOf(user, data.body.trendKg, data.today, { recorded: data.burn.recorded })
  return person && { ...person, measuredRestingKcal: data.burn.resting.kcal }
}
