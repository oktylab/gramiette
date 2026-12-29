import { describe, expect, it } from 'vitest'
import type { GymExercise } from '@/domain/activity'
import { doneSets } from '@/rules/activity/doneSets'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('doneSets, what is kept of the sets somebody typed', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes out a set of 0, and an exercise that has none left', () => {
    const typed: GymExercise[] = [
      {
        id: 'squat',
        sets: [
          { kg: 60, times: 8 },
          { kg: 60, times: 0 },
        ],
      },
      { id: 'own', name: 'Cable curl', sets: [{ kg: 15, times: 0 }] },
      { id: 'crunch', sets: [] },
    ]
    const exercises = [{ id: 'squat', sets: [{ kg: 60, times: 8 }] }]
    expect(doneSets({ way: 'gym', v: 1, exercises: typed })).toEqual({ way: 'gym', v: 1, exercises })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps a set with the weight of the body alone', () => {
    const exercises: GymExercise[] = [{ id: 'pullUp', sets: [{ kg: 0, times: 5 }] }]
    const kept = [{ id: 'pullUp', sets: [{ kg: 0, times: 5 }] }]
    expect(doneSets({ way: 'gym', v: 1, exercises })).toEqual({ way: 'gym', v: 1, exercises: kept })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes a 0 out of push-ups, and leaves a pool as it is', () => {
    expect(doneSets({ way: 'reps', v: 1, sets: [12, 0, 9] })).toEqual({ way: 'reps', v: 1, sets: [12, 9] })
    const pool = { way: 'pool', v: 1, poolM: 25, lengths: 0 } as const
    expect(doneSets(pool)).toEqual({ way: 'pool', v: 1, poolM: 25, lengths: 0 })
  })
})
