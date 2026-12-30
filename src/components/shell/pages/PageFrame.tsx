import { type ReactElement, type ReactNode, useLayoutEffect, useRef } from 'react'
import { Place } from '@/components/ui/wait/Place'
import { pageLayers } from '@/page/gestures/pages/PageLayers'
import { ScreenGuard } from './ScreenGuard'
import { isTask } from '@/page/gestures/pages/tabs'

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
        <ScreenGuard>
          <Place name={null}>{children}</Place>
        </ScreenGuard>
      </div>
    </div>
  )
}
