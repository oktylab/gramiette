import { useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { addDays } from '@/shared/utils/days'
import type { DeficitBlock } from '@/shared/enums/energy'
import { useApp } from '@/frontend/hooks/app/useApp'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'
import { goalsOffered } from '@/frontend/utils/energy/energyGoals'
import type { EnergyOwnPaceProblem } from '@/frontend/utils/energy/energyPaceProblem'
import { deficitBlock } from '@/shared/calculations/energy/lowWeight'
import type { SavedGoal } from '@/shared/calculations/energy/goal'
import type { EnergySuggestion } from '@/frontend/utils/energy/energyPropose'
import type { SetupChange, SetupDraft } from '@/frontend/features/setup/schemas/setupDraft'
import { answersOf } from '@/frontend/features/setup/utils/setupDraft'
import { goalOf, resultOf, resultProblem, setupPerson } from '@/frontend/features/setup/utils/setupResult'
import { bodyQueries } from '@/frontend/queries/bodyQueries'
import { energyQueries } from '@/frontend/queries/energyQueries'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface SetupAnswers {
  draft: SetupDraft
  set: SetupChange
  hasNewWeight: boolean
  block: DeficitBlock | null
  result: EnergySuggestion | null
  goal: SavedGoal | null
  paceProblem: EnergyOwnPaceProblem | null
  today: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useSetupDraft(): SetupAnswers {
  const { user } = useApp()
  const today = useMemo(() => clockCalendar.localISO(), [])
  const [own, setOwn] = useState<Partial<SetupDraft>>({})
  const { data: weights } = useQuery(bodyQueries.readings({ from: addDays(today, -90), to: today, kind: 'weight' }))
  const stored = useQuery(energyQueries.goals()).data?.current ?? null
  const { data: state } = useQuery(energyQueries.state(today))
  const weightKg = weights?.items.at(-1)?.value ?? null
  const learnt = state?.ready ? { burn: state.burn, answers: answersOf(user, weightKg, stored, {}) } : null
  const draft = answersOf(user, weightKg, stored, own)
  const person = setupPerson(draft, user, today)
  const block = person && deficitBlock(person)
  if (draft.goal && !goalsOffered(block).includes(draft.goal)) draft.goal = null
  return {
    draft,
    set: (change) => setOwn((before) => ({ ...before, ...change })),
    hasNewWeight: draft.weightKg !== weightKg,
    block,
    result: state ? resultOf(draft, user, today, learnt) : null,
    goal: goalOf(draft, today),
    paceProblem: resultProblem(draft, user, today, learnt),
    today,
  }
}
