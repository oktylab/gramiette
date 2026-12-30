import { type ReactElement, useEffect, useSyncExternalStore } from 'react'
import { engine } from '@/page/api/engine'
import { bootCover } from '@/page/app/start/bootCover'
import { useBrowserT } from '@/page/app/useBrowserT'

// How far the database is, as the bar of the boot screen. Words only when it does not start.
export function EngineBoot(): ReactElement | null {
  const { step, done, error } = useSyncExternalStore(engine.onBoot, engine.boot, engine.boot)
  const t = useBrowserT()
  useEffect(() => {
    if (step === 'error') bootCover.leave()
    else bootCover.show(done)
  }, [step, done])
  if (step !== 'error') return null
  return (
    <p className="small muted text-center" style={{ marginTop: 20 }} role="status">
      {t('engine.failed')}
      {error && (
        <>
          <br />
          <span className="dim">{error}</span>
        </>
      )}
    </p>
  )
}
