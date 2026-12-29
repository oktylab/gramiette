import { useState } from 'react'
import { ACTIVITY_LIMITS } from '@/config/activity'
import type { ActivityDetail, GymExercise, GymSet } from '@/domain/activity'
import type { Going } from '@/features/activity/live/useGoing'
import { setsOfLast } from '@/features/activity/picture/barGroups'
import { haptic } from '@/page/native/haptics'
import { nextSet } from '@/rules/activity/nextSet'

interface Gym {
  exercises: GymExercise[]
  chosen: number
  current: GymExercise | undefined
  /** the set that comes next, as it is set now */
  aim: GymSet
  setAim: (set: GymSet) => void
  /** seconds of the activity when the rest began */
  restFrom: number | null
  finishSet: () => void
  choose: (i: number) => void
  add: (exercise: Pick<GymExercise, 'id' | 'name'>) => void
  /** takes the newest set off again; null as long as there is none */
  takeBack: (() => void) | null
}

export function useGym({ item, seconds, save }: Going, last: ActivityDetail | null): Gym {
  const exercises = item.detail.way === 'gym' ? item.detail.exercises : []
  const [picked, setPicked] = useState(() =>
    Math.max(
      0,
      exercises.findLastIndex(({ sets }) => sets.length > 0),
    ),
  )
  const [newest, setNewest] = useState(picked)
  const [typed, setTyped] = useState<GymSet | null>(null)
  const [restFrom, setRestFrom] = useState<number | null>(null)
  const chosen = Math.min(picked, Math.max(0, exercises.length - 1))
  const current = exercises[chosen]
  const aimOf = (exercise: GymExercise): GymSet => nextSet(exercise.sets, setsOfLast(last, exercise))
  const aim = typed ?? (current ? aimOf(current) : nextSet([], []))

  const store = (next: GymExercise[]): void => save({ way: 'gym', v: 1, exercises: next })
  const withSets = (i: number, sets: GymSet[]): GymExercise[] =>
    exercises.map((exercise, at) => (at === i ? { ...exercise, sets } : exercise))

  function choose(i: number): void {
    setPicked(i)
    setTyped(null)
  }

  function finishSet(): void {
    if (!current || aim.times < 1 || current.sets.length >= ACTIVITY_LIMITS.sets) return
    haptic('done')
    const done = withSets(chosen, [...current.sets, aim])
    store(done)
    setNewest(chosen)
    setTyped(null)
    setRestFrom(seconds)
    // as many as the last time: on to the next one that has fewer
    const many = setsOfLast(last, current).length
    if (!many || current.sets.length + 1 < many) return
    const next = done.findIndex((exercise) => exercise.sets.length < setsOfLast(last, exercise).length)
    if (next >= 0) setPicked(next)
  }

  function add(exercise: Pick<GymExercise, 'id' | 'name'>): void {
    if (exercises.length >= ACTIVITY_LIMITS.exercises) return
    store([...exercises, { ...exercise, sets: [] }])
    choose(exercises.length)
  }

  function takeBack(): void {
    haptic('off')
    store(withSets(newest, exercises[newest]?.sets.slice(0, -1) ?? []))
    choose(newest)
    setRestFrom(null)
  }

  const undo = exercises[newest]?.sets.length ? takeBack : null
  return { exercises, chosen, current, aim, setAim: setTyped, restFrom, finishSet, choose, add, takeBack: undo }
}
