import { type ReactElement, useEffect, useSyncExternalStore } from 'react'
import { apiEngine } from '@/frontend/services/api/ApiEngine'
import { useShellBootText } from '@/frontend/features/shell/hooks/useShellBootText'
import { shellStartCover } from '@/frontend/features/shell/services/ShellStartCover'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ShellEngineBootProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ShellEngineBoot(_props: ShellEngineBootProps): ReactElement | null {
  const { step, done, error } = useSyncExternalStore(apiEngine.subscribe, apiEngine.now, apiEngine.now)
  const t = useShellBootText()
  useEffect(() => {
    if (step === 'error') shellStartCover.leave()
    else shellStartCover.show(done)
  }, [step, done])
  if (step !== 'error') return null
  return (
    <p className="mt-20 text-center text-14/1.42 text-label-2" role="status">
      {t('engine.failed')}
      {error && (
        <>
          <br />
          <span className="text-label-2">{error}</span>
        </>
      )}
    </p>
  )
}
