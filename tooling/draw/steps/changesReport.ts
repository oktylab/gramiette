import { REPORT } from '../config/report'
import type { Comparison } from './keptPages'
import { type Change, pageChanges } from './pageChanges'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function changesReport({ changed, added, gone }: Comparison, most: number): string {
  const known = changed.filter(({ was }) => was !== null)
  const unknown = changed.filter(({ was }) => was === null).map(({ name }) => name)
  const changes = pageChanges(known)
  const left = changes.length - most
  return [
    ...changes.slice(0, most).map(told),
    ...(left > 0 ? [`and ${left} more kinds of change`] : []),
    ...listed('changed, and what was accepted is neither here nor in the last commit', unknown),
    ...listed('new', added),
    ...listed('gone', gone),
  ].join('\n')
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function told({ element, was, is, names }: Change): string {
  const [old, now] = was.length === 1 && is.length === 1 ? apart(was[0] ?? '', is[0] ?? '') : [cut(was), cut(is)]
  const lines = [...old.map((line) => `  - ${line}`), ...now.map((line) => `  + ${line}`)]
  return [element, ...lines, `  on ${some(names)}`].join('\n')
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function apart(was: string, is: string): [string[], string[]] {
  const most = Math.min(was.length, is.length)
  let start = 0
  while (start < most && was[start] === is[start]) start++
  let end = 0
  while (end < most - start && was.at(-1 - end) === is.at(-1 - end)) end++
  const piece = (line: string): string => {
    const [from, to] = [Math.max(0, start - REPORT.around), Math.max(start, line.length - end) + REPORT.around]
    const middle = line.slice(from, Math.min(to, from + 4 * REPORT.around))
    return `${from ? '…' : ''}${middle}${from + middle.length < line.length ? '…' : ''}`
  }
  return [[piece(was)], [piece(is)]]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function cut(lines: string[]): string[] {
  const most = 3 * REPORT.around
  const shown = lines.slice(0, REPORT.lines).map((line) => (line.length > most ? `${line.slice(0, most)}…` : line))
  return lines.length > REPORT.lines ? [...shown, `and ${lines.length - REPORT.lines} more lines`] : shown
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const listed = (what: string, names: string[]): string[] => (names.length ? [`${what}: ${some(names)}`] : [])

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function some(names: string[]): string {
  const left = names.length - REPORT.names
  return `${names.slice(0, REPORT.names).join(' | ')}${left > 0 ? ` | and ${left} more` : ''}`
}
