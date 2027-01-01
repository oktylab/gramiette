import { vi } from 'vitest'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Range = { from?: number[]; to?: number[] }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const isBefore = (a: number[], b: number[]): boolean => {
  const at = a.findIndex((one, i) => one !== b[i])
  return at === -1 ? a.length < b.length : at >= b.length ? false : (a[at] ?? 0) < (b[at] ?? 0)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function stubKeyedStore(): Map<number[], string> {
  const kept = new Map<number[], string>()
  const sorted = (): [number[], string][] => [...kept].sort(([a], [b]) => (isBefore(a, b) ? -1 : 1))
  const isIn = (key: number[], { from = [], to = [Infinity] }: Range): boolean =>
    !isBefore(key, from) && !isBefore(to, key)
  const answer = <T>(result: T): { result: T; onsuccess?: () => void } => {
    const asked: { result: T; onsuccess?: () => void } = { result }
    queueMicrotask(() => asked.onsuccess?.())
    return asked
  }
  const store = {
    put: (lines: string, key: number[]) => answer(kept.set(key, lines)),
    clear: () => answer(kept.clear()),
    getAllKeys: () => answer(sorted().map(([key]) => key)),
    getAll: (range: Range) => answer(sorted().flatMap(([key, lines]) => (isIn(key, range) ? [lines] : []))),
    delete: (range: Range) => {
      for (const key of [...kept.keys()]) if (isIn(key, range)) kept.delete(key)
      return answer(undefined)
    },
  }
  vi.stubGlobal('IDBKeyRange', {
    bound: (from: number[], to: number[]): Range => ({ from, to }),
    lowerBound: (from: number[]): Range => ({ from }),
    upperBound: (to: number[]): Range => ({ to }),
  })
  vi.stubGlobal('indexedDB', { open: () => answer({ transaction: () => ({ objectStore: () => store }) }) })
  return kept
}
