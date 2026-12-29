import { useState } from 'react'

// What of a saved activity is looked at: one place on a graph, or one kilometre, never both.
export interface Looked {
  /** which of the graphs */
  line: number
  at: number | null
  km: number | null
  onLine: (line: number) => void
  onAt: (at: number) => void
  /** the one that is chosen already is let go */
  onKm: (km: number) => void
}

export function useLook(): Looked {
  const [{ line, at, km }, setLook] = useState<Pick<Looked, 'line' | 'at' | 'km'>>({ line: 0, at: null, km: null })
  return {
    line,
    at,
    km,
    onLine: (next) => setLook({ line: next, at: null, km: null }),
    onAt: (next) => setLook({ line, at: next, km: null }),
    onKm: (next) => setLook({ line, at: null, km: next === km ? null : next }),
  }
}
