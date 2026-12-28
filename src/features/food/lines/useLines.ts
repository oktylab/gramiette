import { useState } from 'react'
import { type Line, withLine } from './line'

export interface Lines {
  lines: Line[]
  add: (line: Line) => void
  change: (key: string, change: Partial<Line>) => void
  remove: (key: string) => void
  clear: () => void
}

export function useLines(first: Line[] = []): Lines {
  const [lines, setLines] = useState(first)
  return {
    lines,
    add: (line) => setLines((all) => withLine(all, line)),
    change: (key, change) => setLines((all) => all.map((line) => (line.key === key ? { ...line, ...change } : line))),
    remove: (key) => setLines((all) => all.filter((line) => line.key !== key)),
    clear: () => setLines([]),
  }
}
