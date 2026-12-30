import { activities } from '@/contracts/activities'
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
import { nutrients } from '@/contracts/nutrients'
import { profile } from '@/contracts/profile'
import { readings } from '@/contracts/readings'
import { recipes } from '@/contracts/recipes'
import { rings } from '@/contracts/rings'
import { targets } from '@/contracts/targets'
import type { EndpointSpec } from '@/core/endpoint'

const ANALYTICS = [history, nutrients, rings]

const PLAN = [checkIns, energy, goals, targets, diary, ...ANALYTICS]

const ROWS: readonly Row[] = [
  { changed: activities, outdates: [energy, ...ANALYTICS] },
  { changed: checkIns, outdates: PLAN },
  { changed: days, outdates: [energy, diary, ...ANALYTICS] },
  { changed: diaryEntries, outdates: [energy, diary, habits, ...ANALYTICS] },
  { changed: foods, outdates: [favourites] },
  { changed: goals, outdates: PLAN },
  { changed: profile, outdates: [energy, targets, diary, ...ANALYTICS] },
  { changed: readings, outdates: [energy, goals, ...ANALYTICS] },
  { changed: recipes, outdates: [diary] },
  { changed: targets, outdates: [energy, diary, ...ANALYTICS] },
]

export type Resource = Record<string, EndpointSpec>

export interface Row {
  changed: Resource
  outdates: readonly Resource[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function isOutdatedBy(changed: Resource, path: string): boolean {
  const outdates = ROWS.find((row) => row.changed === changed)?.outdates ?? []
  return [changed, ...outdates].some((resource) => startsOf(resource).some((start) => isUnder(start, path)))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function startsOf(resource: Resource): string[] {
  return Object.values(resource).map(({ path }) => path.split('[')[0] ?? path)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isUnder(start: string, path: string): boolean {
  return path.startsWith(start) && (start.endsWith('/') || ['', '/', '?'].includes(path.charAt(start.length)))
}
