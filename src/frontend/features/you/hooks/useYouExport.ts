import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { QUERY_OUTDATES } from '@/frontend/config/query/queryOutdates'
import type { YouExportChoice, YouExportStage, YouExportWanted } from '@/frontend/features/you/schemas/youExport'
import { type YouExportCall, youExportFile } from '@/frontend/features/you/services/youExportFile'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouExport {
  stage: YouExportStage
  choose: (choice: YouExportChoice) => void
  make: (wanted: YouExportWanted) => void
  back: () => void
  close: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useYouExport(begin: YouExportChoice, onClose: () => void): YouExport {
  const [stage, setStage] = useState<YouExportStage>(begin)
  const { mutate } = useMutation({
    meta: { invalidates: QUERY_OUTDATES.nothing },
    scope: { id: 'export' },
    mutationFn: (call: YouExportCall) => youExportFile(call),
  })
  const halt = (): void => void (stage.is === 'making' && stage.stop.abort())

  function make(wanted: YouExportWanted): void {
    if (stage.is === 'making' || stage.is === 'made') return
    const before = stage
    const stop = new AbortController()
    const whileMaking = (next: (now: Extract<YouExportStage, { is: 'making' }>) => YouExportStage): void =>
      setStage((now) => (now.is === 'making' && now.stop === stop ? next(now) : now))
    setStage({ is: 'making', wanted, done: 0, stop, before })
    mutate(
      { wanted, signal: stop.signal, onDone: (done) => whileMaking((now) => ({ ...now, done })) },
      {
        onSuccess: (file) => whileMaking(() => (file ? { is: 'made', wanted, file, before } : before)),
        onError: () => whileMaking(() => before),
      },
    )
  }

  function back(): void {
    halt()
    setStage('before' in stage ? stage.before : begin)
  }

  return {
    stage,
    choose: setStage,
    make,
    back,
    close: () => {
      halt()
      onClose()
    },
  }
}
