import { Activity, type ComponentType, type ReactElement, type ReactNode, useEffect, useRef, useState } from 'react'
import { usePath } from '@/page/address/usePath'
import { pageLayers } from '@/page/gestures/pages/PageLayers'
import { tellSystemBack } from '@/page/gestures/pages/systemBack'
import { onQuiet } from '@/page/wait/fade'
import { PageBody } from './PageBody'
import { PageFrame } from './PageFrame'
import type { ScreenTable } from './ScreenTable'

interface PageStackProps {
  tabs: Record<string, ComponentType>
  table: ScreenTable
  children: ReactNode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function PageStack({ tabs, table, children }: PageStackProps): ReactElement {
  const path = usePath()
  const [visited, setVisited] = useState<string[]>([])
  const isTab = path in tabs
  if (isTab && !visited.includes(path)) setVisited([...visited, path])
  const below = useRef<HTMLDivElement>(null)

  const nextTab = Object.keys(tabs).find((tab) => !visited.includes(tab))
  useEffect(
    () => (nextTab ? onQuiet(() => setVisited((before) => [...before, nextTab])) : readAhead(table)),
    [nextTab, table],
  )
  useEffect(tellSystemBack, [path])
  useEffect(() => (below.current ? pageLayers.start(below.current) : undefined), [])

  return (
    <>
      <main className="app app-stack">
        {(isTab ? visited : [...visited, path]).map((page) => (
          <Activity key={page} mode={page === path ? 'visible' : 'hidden'}>
            <PageFrame path={page}>
              <PageBody path={page} tab={tabs[page]} table={table}>
                {children}
              </PageBody>
            </PageFrame>
          </Activity>
        ))}
      </main>
      <div className="page-layers" ref={below} />
    </>
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function readAhead(table: ScreenTable): () => void {
  let stop: (() => void) | undefined
  function next(): void {
    const name = table.missing
    stop = name === undefined ? undefined : onQuiet(() => void table.load(name).then(next, () => undefined))
  }
  next()
  return () => stop?.()
}
