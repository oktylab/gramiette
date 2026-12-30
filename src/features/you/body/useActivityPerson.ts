import { useEnergyToday } from '@/features/you/useEnergyToday'
import { useApp } from '@/page/app/useApp'
import type { Person } from '@/rules/energy/burn'
import { personOf } from '@/rules/energy/person'

// The person the engine reckons with, null while a fact is missing. Its own resting energy goes in, so that a level here and "How
// it adds up" are one sum.
export function useActivityPerson(): Person | null {
  const { user } = useApp()
  const state = useEnergyToday()
  if (!state.ready) return null
  const { person } = personOf(user, state.body.trendKg, state.today, { recorded: state.burn.recorded })
  return person && { ...person, measuredRestingKcal: state.burn.resting.kcal }
}
