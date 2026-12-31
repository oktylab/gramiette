import { useState } from 'react'
import type { FoodLine } from '@/frontend/utils/foods/foodLines'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface FoodLines {
  lines: FoodLine[]
  isChanged: boolean
  change: (key: string, change: Partial<FoodLine>) => void
  remove: (key: string) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useFoodLines(start: () => FoodLine[]): FoodLines {
  const [lines, setLines] = useState(start)
  const [isChanged, setIsChanged] = useState(false)
  const put = (next: (all: FoodLine[]) => FoodLine[]): void => {
    setIsChanged(true)
    setLines(next)
  }
  return {
    lines,
    isChanged,
    change: (key, change) => put((all) => all.map((line) => (line.key === key ? { ...line, ...change } : line))),
    remove: (key) => put((all) => all.filter((line) => line.key !== key)),
  }
}
