import type { ActivityKind } from '@/domain/activity'

const NAMES: [RegExp, ActivityKind][] = [
  [/run|jog|walk|hik|foot/, 'foot'],
  [/cycl|bik|ride|riding/, 'bike'],
]

// How other apps call it. Null for all else, such as rowing.
export const kindNamed = (name: string): ActivityKind | null =>
  NAMES.find(([names]) => names.test(name.toLowerCase()))?.[1] ?? null
