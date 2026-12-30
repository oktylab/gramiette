import { use, useState } from 'react'
import type { Area } from '@/page/map/offline/area'
import type { Remembered } from '@/page/map/offline/known/Remembered'

// What there is to know about a place. The place around the component waits until it is there, and after that it stays as
// it is, whatever else comes to the phone meanwhile.
export function useKnown<T>(remembered: Remembered<T>, area: Area): T | null {
  const [first, setFirst] = useState<{ answer: T | null } | null>(null)
  if (first) return first.answer
  const known = remembered.get(area)
  const answer = known === undefined ? use(remembered.load(area)) : known
  setFirst({ answer })
  return answer
}
