import { mean } from '@/domain/numbers'
import type { WeekSummary } from '@/domain/reminders'

const NEARLY = 0.9

interface Day {
  kcal: number | null
  protein: number | null
  target: { protein?: number } | null
}

export function weekSummary(days: Day[]): WeekSummary {
  const logged = days.flatMap(({ kcal, protein, target }) => (kcal ? [{ kcal, protein, goal: target?.protein }] : []))
  const withGoal = logged.flatMap(({ protein, goal }) => (goal && protein !== null ? [{ protein, goal }] : []))
  return {
    logged: logged.length,
    of: days.length,
    avgKcal: logged.length > 0 ? Math.round(mean(logged.map(({ kcal }) => kcal))) : null,
    proteinHit: withGoal.filter(({ protein, goal }) => protein >= NEARLY * goal).length,
    proteinDays: withGoal.length,
  }
}
