import { useState } from 'react'
import { energy } from '@/contracts/energy'
import { goals } from '@/contracts/goals'
import { readings } from '@/contracts/readings'
import { addDays } from '@/domain/days'
import type { DeficitBlock } from '@/domain/energy'
import { useLater } from '@/page/api/useLater'
import { useApp } from '@/page/app/useApp'
import { localISO } from '@/page/format/days'
import type { OwnPaceProblem, SavedGoal } from '@/rules/energy/plan/ownPace'
import type { Suggestion } from '@/rules/energy/plan/propose'
import { answersOf, type Draft, type SetDraft } from './draft'
import { blockOf, goalOf, type Learnt, paceProblem, resultOf } from './resultOf'

const WEIGHT_DAYS = 90

export interface Answers {
  draft: Draft
  set: SetDraft
  hasNewWeight: boolean
  block: DeficitBlock | null
  result: Suggestion | null
  goal: SavedGoal | null
  paceProblem: OwnPaceProblem | null
  today: string
}

export function useDraft(): Answers {
  const { user } = useApp()
  const [today] = useState(() => localISO())
  const [own, setOwn] = useState<Partial<Draft>>({})
  const weights = useLater(readings.list, {
    query: { from: addDays(today, -WEIGHT_DAYS), to: today, kind: 'weight' },
  })
  const stored = useLater(goals.list, {})?.current ?? null
  const state = useLater(energy.get, { query: { date: today } })
  const weightKg = weights?.items.at(-1)?.value ?? null

  const learnt: Learnt | null = state?.ready
    ? { burn: state.burn, answers: answersOf(user, weightKg, stored, {}) }
    : null
  const draft = answersOf(user, weightKg, stored, own)
  const block = blockOf(draft, user)
  if (block && (draft.goal === 'lose' || draft.goal === 'recomp')) draft.goal = null
  return {
    draft,
    set: (change) => setOwn((before) => ({ ...before, ...change })),
    hasNewWeight: Boolean(own.weightKg),
    block,
    result: state ? resultOf(draft, user, learnt) : null,
    goal: goalOf(draft, today),
    paceProblem: paceProblem(draft, user, learnt, today),
    today,
  }
}
