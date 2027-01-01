import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { QUERY_OUTDATES } from '@/frontend/config/query/queryOutdates'
import { phoneSeen } from '@/frontend/services/phone/phoneSeen'
import type { PhoneFile } from '@/frontend/services/phone/phoneShare'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface ExportCall<Wanted> {
  wanted: Wanted
  signal: AbortSignal
  onDone: (done: number) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export type ExportWork<Wanted> =
  | { is: 'making'; wanted: Wanted; done: number; stop: AbortController }
  | { is: 'made'; wanted: Wanted; file: PhoneFile }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Export<Wanted> {
  work: ExportWork<Wanted> | null
  make: (wanted: Wanted) => void
  drop: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useExport<Wanted>(fileOf: (call: ExportCall<Wanted>) => Promise<PhoneFile | null>): Export<Wanted> {
  const [work, setWork] = useState<ExportWork<Wanted> | null>(null)
  const { mutate } = useMutation({
    meta: { invalidates: QUERY_OUTDATES.nothing },
    scope: { id: 'export' },
    mutationFn: async (call: ExportCall<Wanted>) => {
      const since = performance.now()
      const file = await fileOf(call)
      if (file) await phoneSeen(since)
      return call.signal.aborted ? null : file
    },
  })

  function make(wanted: Wanted): void {
    if (work) return
    const stop = new AbortController()
    const whileMaking = (
      next: (now: Extract<ExportWork<Wanted>, { is: 'making' }>) => ExportWork<Wanted> | null,
    ): void => setWork((now) => (now?.is === 'making' && now.stop === stop ? next(now) : now))
    setWork({ is: 'making', wanted, done: 0, stop })
    mutate(
      { wanted, signal: stop.signal, onDone: (done) => whileMaking((now) => ({ ...now, done })) },
      {
        onSuccess: (file) => whileMaking(() => file && { is: 'made', wanted, file }),
        onError: () => whileMaking(() => null),
      },
    )
  }

  function drop(): void {
    if (work?.is === 'making') work.stop.abort()
    setWork(null)
  }

  return { work, make, drop }
}
