import { describe, expect, it } from 'vitest'
import { breaks } from '@/contracts/breaks'
import { checkIns } from '@/contracts/checkIns'
import { days } from '@/contracts/days'
import { diaryEntries } from '@/contracts/diaryEntries'
import { foods } from '@/contracts/foods'
import { goals } from '@/contracts/goals'
import { profile } from '@/contracts/profile'
import { readings } from '@/contracts/readings'
import { recipes } from '@/contracts/recipes'
import { targets } from '@/contracts/targets'
import { isOutdatedBy } from '@/page/api/dependsOn'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('isOutdatedBy, what a change makes old', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.each([
    ['a reading', readings, 'analytics/history analytics/nutrients analytics/rings energy goals readings'],
    [
      'an entry',
      diaryEntries,
      'analytics/history analytics/nutrients analytics/rings diary/2026-03-01 energy foods/recent',
    ],
    ['the status of a day', days, 'analytics/history analytics/nutrients analytics/rings days diary/2026-03-01 energy'],
    [
      'a check-in',
      checkIns,
      'analytics/history analytics/nutrients analytics/rings checkin diary/2026-03-01 energy goals me/targets',
    ],
    [
      'a break',
      breaks,
      'analytics/history analytics/nutrients analytics/rings checkin diary/2026-03-01 energy goals me/targets',
    ],
    [
      'a goal',
      goals,
      'analytics/history analytics/nutrients analytics/rings checkin diary/2026-03-01 energy goals me/targets',
    ],
    [
      'the targets',
      targets,
      'analytics/history analytics/nutrients analytics/rings diary/2026-03-01 energy me/targets',
    ],
    [
      'the person and their settings',
      profile,
      'analytics/history analytics/nutrients analytics/rings diary/2026-03-01 energy me/targets',
    ],
    ['a food', foods, 'favourites foods foods/recent'],
    ['a recipe', recipes, 'diary/2026-03-01 recipes'],
  ])('%s', (_, changed, expected) => {
    // one question of each kind, as the screens ask them
    const questions = [
      '/api/v1/analytics/history?from=2026-03-01&to=2026-03-07',
      '/api/v1/analytics/nutrients?from=2026-03-01&to=2026-03-07',
      '/api/v1/analytics/rings?from=2026-03-01&to=2026-03-07',
      '/api/v1/checkin',
      '/api/v1/days?from=2026-03-01&to=2026-03-07',
      '/api/v1/diary/2026-03-01',
      '/api/v1/energy?date=2026-03-01',
      '/api/v1/favourites',
      '/api/v1/foods?q=oats',
      '/api/v1/foods/recent',
      '/api/v1/goals',
      '/api/v1/me/targets',
      '/api/v1/readings?from=2026-03-01&to=2026-03-07&kind=weight',
      '/api/v1/recipes',
    ]
    const outdated = questions.filter((path) => isOutdatedBy(changed, path))
    expect(outdated.map((path) => path.replace(/^\/api\/v1\/|\?.*$/g, ''))).toEqual(expected.split(' '))
  })
})
