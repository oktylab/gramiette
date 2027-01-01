import { type ReactElement, type ReactNode, useLayoutEffect, useRef } from 'react'
import { UiErrorGuard } from '@/frontend/components/ui/wait/UiErrorGuard'
import { UiWaiting } from '@/frontend/components/ui/wait/UiWaiting'
import { shellPageLayers } from '@/frontend/features/shell/services/ShellPageLayers'
import { UI_PAGE_LOOKS } from '@/frontend/config/ui/uiPageLooks'
import { isTask } from '@/frontend/utils/gestures/gestureTabs'
import { ShellScreenError } from './ShellScreenError'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ShellPageFrameProps {
  path: string
  children: ReactNode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ShellPageFrame({ path, children }: ShellPageFrameProps): ReactElement {
  const frame = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const page = frame.current
    if (!page) return
    shellPageLayers.show(page, path)
    return () => shellPageLayers.leave(page, path)
  }, [path])
  const size = path === '/activity' ? 'whole' : 'plain'
  return (
    <div
      ref={frame}
      className={UI_PAGE_LOOKS[size]}
      data-page=""
      data-appears=""
      data-path={path}
      data-task={isTask(path) || undefined}
    >
      <div className="*:last:*:last:mb-0 *:last:mb-0 in-data-layer:will-change-transform">
        <UiErrorGuard instead={(error, reset) => <ShellScreenError error={error} onReset={reset} />}>
          <UiWaiting>{children}</UiWaiting>
        </UiErrorGuard>
      </div>
    </div>
  )
}
