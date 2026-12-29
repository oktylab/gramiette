import { useState } from 'react'
import type { Line } from './line'

export interface Lines {
  lines: Line[]
  change: (key: string, change: Partial<Line>) => void
  remove: (key: string) => void
}

export function useLines(first: Line[]): Lines {
  const [lines, setLines] = useState(first)
  return {
    lines,
    change: (key, change) => setLines((all) => all.map((line) => (line.key === key ? { ...line, ...change } : line))),
    remove: (key) => setLines((all) => all.filter((line) => line.key !== key)),
  }
}
