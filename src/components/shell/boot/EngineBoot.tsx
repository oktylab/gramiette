import { type ReactElement, useEffect, useSyncExternalStore } from 'react'
import { engine } from '@/page/api/engine'
import { bootCover } from '@/page/app/start/boot'
import { useBrowserT } from '@/page/app/useBrowserT'

export function EngineBoot(): ReactElement | null {
  const { step, done, error } = useSyncExternalStore(engine.subscribe, engine.now, engine.now)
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
