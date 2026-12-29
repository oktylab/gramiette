import { bodyWeights } from '@/contracts/bodyWeights'
import { breaks } from '@/contracts/breaks'
import { checkIns } from '@/contracts/checkIns'
import { days } from '@/contracts/days'
import { diary } from '@/contracts/diary'
import { diaryEntries } from '@/contracts/diaryEntries'
import { energy } from '@/contracts/energy'
import { favourites } from '@/contracts/favourites'
import { foods } from '@/contracts/foods'
import { goals } from '@/contracts/goals'
import { habits } from '@/contracts/habits'
import { history } from '@/contracts/history'
import { intakes } from '@/contracts/intakes'
import { measurements } from '@/contracts/measurements'
import { nutrients } from '@/contracts/nutrients'
import { profile } from '@/contracts/profile'
import { recipes } from '@/contracts/recipes'
import { rings } from '@/contracts/rings'
import { stack } from '@/contracts/stack'
import { supplements } from '@/contracts/supplements'
import { targets } from '@/contracts/targets'
import type { EndpointSpec } from '@/core/endpoint'

// The contract of one resource, such as bodyWeights.
export type Resource = Record<string, EndpointSpec>

interface Row {
  changed: Resource
  outdates: readonly Resource[]
}

const ANALYTICS = [history, nutrients, rings]
const PLAN = [checkIns, energy, goals, targets, diary, ...ANALYTICS]

// What is worked out from a resource, beside its own answers. One that is not here is used by nothing else.
const ROWS: readonly Row[] = [
  { changed: bodyWeights, outdates: [energy, goals, ...ANALYTICS] },
  { changed: breaks, outdates: PLAN },
  { changed: checkIns, outdates: PLAN },
  { changed: days, outdates: [energy, diary, ...ANALYTICS] },
  { changed: diaryEntries, outdates: [energy, diary, habits, ...ANALYTICS] },
  { changed: foods, outdates: [favourites] },
  { changed: goals, outdates: PLAN },
  // energy too: creatine holds water, and the scale shows it
  { changed: intakes, outdates: [stack, supplements, energy, diary, ...ANALYTICS] },
  { changed: measurements, outdates: [energy] },
  // the settings hold the meals, the day's start and the references
  { changed: profile, outdates: [energy, targets, diary, ...ANALYTICS] },
  // the entries that were it name it
  { changed: recipes, outdates: [diary] },
  { changed: stack, outdates: [intakes, supplements, diary, ...ANALYTICS] },
  { changed: supplements, outdates: [intakes, stack, diary, ...ANALYTICS] },
  { changed: targets, outdates: [energy, diary, ...ANALYTICS] },
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function isOutdatedBy(changed: Resource, path: string): boolean {
  const outdates = ROWS.find((row) => row.changed === changed)?.outdates ?? []
  return [changed, ...outdates].some((resource) => startsOf(resource).some((start) => isUnder(start, path)))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Up to the first part that differs from question to question: '/api/v1/days/' for '/api/v1/days/[date]'.
function startsOf(resource: Resource): string[] {
  return Object.values(resource).map(({ path }) => path.split('[')[0] ?? path)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Whole parts only: '/api/v1/me' is not the start of '/api/v1/measurements'.
function isUnder(start: string, path: string): boolean {
  return path.startsWith(start) && (start.endsWith('/') || ['', '/', '?'].includes(path.charAt(start.length)))
}
