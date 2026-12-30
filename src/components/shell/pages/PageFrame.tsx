import { type ReactElement, type ReactNode, useLayoutEffect, useRef } from 'react'
import { ErrorGuard } from '@/components/ui/wait/ErrorGuard'
import { Place } from '@/components/ui/wait/Place'
import { pageLayers } from '@/page/gestures/pages/PageLayers'
import { isTask } from '@/page/gestures/pages/tabs'
import { ScreenError } from './ScreenError'

export function PageFrame({ path, children }: { path: string; children: ReactNode }): ReactElement {
  const frame = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const page = frame.current
    if (!page) return
    pageLayers.show(page, path)
    return () => pageLayers.leave(page, path)
  }, [path])
  return (
    <div ref={frame} className="page" data-path={path} data-task={isTask(path) || undefined}>
      <div className="page-in">
        <ErrorGuard instead={(error, reset) => <ScreenError error={error} reset={reset} />}>
          <Place name={null}>{children}</Place>
        </ErrorGuard>
      </div>
    </div>
  )
}
