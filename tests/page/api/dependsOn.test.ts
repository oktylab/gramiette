import { describe, expect, it } from 'vitest'
import { bodyWeights } from '@/contracts/bodyWeights'
import { breaks } from '@/contracts/breaks'
import { checkIns } from '@/contracts/checkIns'
import { days } from '@/contracts/days'
import { diaryEntries } from '@/contracts/diaryEntries'
import { foods } from '@/contracts/foods'
import { goals } from '@/contracts/goals'
import { intakes } from '@/contracts/intakes'
import { measurements } from '@/contracts/measurements'
import { profile } from '@/contracts/profile'
import { recipes } from '@/contracts/recipes'
import { stack } from '@/contracts/stack'
import { supplements } from '@/contracts/supplements'
import { targets } from '@/contracts/targets'
import { isOutdatedBy, type Resource } from '@/page/api/dependsOn'

// One question of each kind, as the screens ask them.
const QUESTIONS = [
  '/api/v1/analytics/history?from=2026-03-01&to=2026-03-07',
  '/api/v1/analytics/nutrients?from=2026-03-01&to=2026-03-07',
  '/api/v1/analytics/rings?from=2026-03-01&to=2026-03-07',
  '/api/v1/body-weights?from=2026-03-01&to=2026-03-07',
  '/api/v1/checkin',
  '/api/v1/days?from=2026-03-01&to=2026-03-07',
  '/api/v1/diary/2026-03-01',
  '/api/v1/energy?date=2026-03-01',
  '/api/v1/favourites',
  '/api/v1/foods?q=oats',
  '/api/v1/foods/recent',
  '/api/v1/goals',
  '/api/v1/intakes?from=2026-03-01&to=2026-03-07',
  '/api/v1/me/targets',
  '/api/v1/measurements',
  '/api/v1/recipes',
  '/api/v1/stack?date=2026-03-01',
  '/api/v1/supplements?q=zinc',
  '/api/v1/supplements/1/guide?date=2026-03-01&servings=1',
]
const ANALYTICS = ['analytics/history', 'analytics/nutrients', 'analytics/rings']
const SUPPLEMENTS = ['stack', 'supplements', 'supplements/1/guide']
const PLAN = [...ANALYTICS, 'checkin', 'diary/2026-03-01', 'energy', 'goals', 'me/targets']

const outdatedBy = (changed: Resource): string[] =>
  QUESTIONS.filter((path) => isOutdatedBy(changed, path)).map((path) => path.replace(/^\/api\/v1\/|\?.*$/g, ''))

describe('what a change makes old', () => {
  it.each([
    ['a weight', bodyWeights, [...ANALYTICS, 'body-weights', 'energy', 'goals']],
    ['a measurement', measurements, ['energy', 'measurements']],
    ['an entry', diaryEntries, [...ANALYTICS, 'diary/2026-03-01', 'energy', 'foods/recent']],
    ['the status of a day', days, [...ANALYTICS, 'days', 'diary/2026-03-01', 'energy']],
    ['a check-in', checkIns, PLAN],
    ['a break', breaks, PLAN],
    ['a goal', goals, PLAN],
    ['the targets', targets, [...ANALYTICS, 'diary/2026-03-01', 'energy', 'me/targets']],
    ['the person and their settings', profile, [...ANALYTICS, 'diary/2026-03-01', 'energy', 'me/targets']],
    ['a food', foods, ['favourites', 'foods', 'foods/recent']],
    ['a recipe', recipes, ['diary/2026-03-01', 'recipes']],
    ['a dose', intakes, [...ANALYTICS, 'diary/2026-03-01', 'energy', 'intakes', ...SUPPLEMENTS]],
    ['the stack', stack, [...ANALYTICS, 'diary/2026-03-01', 'intakes', ...SUPPLEMENTS]],
    ['a supplement', supplements, [...ANALYTICS, 'diary/2026-03-01', 'intakes', ...SUPPLEMENTS]],
  ])('%s', (_, changed, expected) => {
    expect(outdatedBy(changed)).toEqual(expected)
  })
})
