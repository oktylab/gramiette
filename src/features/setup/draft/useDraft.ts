import { useState } from 'react'
import { readings } from '@/contracts/readings'
import { energy } from '@/contracts/energy'
import { goals } from '@/contracts/goals'
import { addDays } from '@/domain/days'
import type { DeficitBlock } from '@/domain/energy'
import { useAnswer } from '@/page/api/useAnswer'
import { useApp } from '@/page/app/useApp'
import { localISO } from '@/page/format/days'
import type { SavedGoal } from '@/rules/energy/ownPace'
import type { OwnPaceProblem } from '@/rules/energy/ownPaceProblem'
import type { Suggestion } from '@/rules/energy/suggest'
import { answersOf, blockOf, type Draft, goalOf, resultOf, type SetDraft } from './draft'
import type { Learnt } from './learnt'
import { paceProblem } from './draftPace'
import { WEIGHT_DAYS } from './useDraft.const'

export interface Answers {
  draft: Draft
  set: SetDraft
  /** whether the weight was typed here, and is not the one from the diary */
  hasNewWeight: boolean
  /** why losing weight is not offered */
  block: DeficitBlock | null
  /** null until everything is answered */
  result: Suggestion | null
  /** what will be saved */
  goal: SavedGoal | null
  /** what was set and cannot be */
  paceProblem: OwnPaceProblem | null
  today: string
}

// The answers so far, over what is already known of the person.
export function useDraft(): Answers {
  const { user } = useApp()
  const [today] = useState(() => localISO())
  const [own, setOwn] = useState<Partial<Draft>>({})
  const weights = useAnswer(readings.list, {
    query: { from: addDays(today, -WEIGHT_DAYS), to: today, kind: 'weight' },
  })
  const stored = useAnswer(goals.list, {}).data?.current ?? null
  const state = useAnswer(energy.get, { query: { date: today } }).data
  const weightKg = weights.data?.items.at(-1)?.value ?? null

  const learnt: Learnt | null = state?.ready
    ? { burn: state.burn, answers: answersOf(user, weightKg, stored, {}) }
    : null
  const draft = answersOf(user, weightKg, stored, own)
  const block = blockOf(draft, user)
  // An earlier choice that does not fit the body given since.
  if (block && (draft.goal === 'lose' || draft.goal === 'recomp')) draft.goal = null
  return {
    draft,
    set: (change) => setOwn((before) => ({ ...before, ...change })),
    hasNewWeight: Boolean(own.weightKg),
    block,
    // the learnt burn is waited for, or the first guess would show for a moment
    result: state ? resultOf(draft, user, learnt) : null,
    goal: goalOf(draft, today),
    paceProblem: paceProblem(draft, user, learnt, today),
    today,
  }
}
