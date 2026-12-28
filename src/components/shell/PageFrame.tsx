import { type ReactNode, useLayoutEffect, useRef } from 'react'
import { pageLayers } from '@/page/gestures/PageLayers'
import { isTask } from '@/page/gestures/tabs'

export function PageFrame({ path, children }: { path: string; children: ReactNode }): ReactNode {
  const frame = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const page = frame.current
    if (!page) return
    pageLayers.show(page, path)
    return () => pageLayers.leave(page, path)
  }, [path])
  return (
    <div ref={frame} className="page" data-path={path} data-task={isTask(path) || undefined}>
      <div className="page-in">{children}</div>
    </div>
  )
}
