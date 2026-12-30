import type { ActivityKind, Fixes } from '@/domain/activity'

const NAMES: [RegExp, ActivityKind][] = [
  [/run|jog|walk|hik|foot/, 'foot'],
  [/cycl|bik|ride|riding/, 'bike'],
]

export interface FileRoute {
  id: string | null
  start: number
  end: number
  kind: ActivityKind | null
  distanceM: number | null
  fixes: Fixes
}

export interface Span {
  start: number
  end: number
}

export function isSameTime(one: Span, other: Span): boolean {
  const shared = Math.min(one.end, other.end) - Math.max(one.start, other.start)
  const shorter = Math.min(one.end - one.start, other.end - other.start)
  return shared > 0 && shared >= shorter / 2
}

export const kindNamed = (name: string): ActivityKind | null =>
  NAMES.find(([names]) => names.test(name.toLowerCase()))?.[1] ?? null
