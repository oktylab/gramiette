import type { Said } from './saidOf'

export const isDrawnAt = ({ is, stands, isSure }: Said, i: number): boolean =>
  stands.has(i) && is[i] === 'straight' && !!isSure[i]

export const isDrawnOver = ({ is, isSure }: Said, from: number, to: number): boolean =>
  !is.some((what, i) => i >= from && i <= to && what === 'straight' && !isSure[i])

export const isInto = ({ is, isSure }: Said, to: number): boolean => !!isSure[to] && is[to - 1] !== 'gone'

export const isMoved = (said: Said, from: number, to: number): boolean =>
  (said.is[to] === 'gone' && !isInto(said, to)) ||
  (!!said.isTimed[from] && !!said.isTimed[to] && said.is[to] !== 'stop') ||
  said.is.slice(from, to + 1).some((is, i) => is === 'straight' && said.isSure[from + i])

export function sureGap({ is, isSure }: Said, from: number, to: number): [number, number] | null {
  let [first, last] = [-1, -1]
  for (let i = from; i <= to; i++) {
    if (!isSure[i] || (is[i] !== 'break' && is[i] !== 'straight')) continue
    if (first < 0) first = i
    last = i
  }
  return first < 0 ? null : [Math.max(from, first - 1), Math.min(to, last + 1)]
}

export const isBridged = ({ isSure }: Said, i: number): boolean => !!isSure[i - 1] && !!isSure[i]
