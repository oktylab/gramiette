import { use, useState } from 'react'
import type { Area } from '@/page/atlas/offline/area'
import type { Remembered } from '@/page/atlas/offline/Remembered'

export function useKnown<T>(remembered: Remembered<T>, area: Area): T | null {
  const [first, setFirst] = useState<{ answer: T | null } | null>(null)
  if (first) return first.answer
  const known = remembered.get(area)
  const answer = known === undefined ? use(remembered.load(area)) : known
  setFirst({ answer })
  return answer
}
