import type { ActivityDetail } from '@/domain/activity'

// What is kept of the sets somebody typed: one that was done 0 times is none, and neither is an exercise without sets.
export function doneSets(detail: ActivityDetail): ActivityDetail {
  if (detail.way === 'reps') return { ...detail, sets: detail.sets.filter((times) => times > 0) }
  if (detail.way !== 'gym') return detail
  const exercises = detail.exercises
    .map((exercise) => ({ ...exercise, sets: exercise.sets.filter(({ times }) => times > 0) }))
    .filter(({ sets }) => sets.length > 0)
  return { ...detail, exercises }
}
