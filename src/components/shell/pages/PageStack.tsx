import { Activity, type ComponentType, type ReactElement, type ReactNode, useEffect, useRef, useState } from 'react'
import { pageLayers } from '@/page/gestures/pages/PageLayers'
import { tellSystemBack } from '@/page/gestures/pages/systemBack'
import { onQuiet } from '@/page/wait/onQuiet'
import { PageBody } from './PageBody'
import { PageFrame } from './PageFrame'
import { readAhead } from './readAhead'
import type { ScreenTable } from './ScreenTable'
import { usePath } from '@/page/address/usePath'

interface PageStackProps {
  /** the screens of the tabs, by their path */
  tabs: Record<string, ComponentType>
  /** every other one */
  table: ScreenTable
  /** what Next has for an address the app does not have */
  children: ReactNode
}

// One page at a time, each in a frame of its own that moves. A tab that was visited stays, hidden, with what was typed,
// opened and scrolled in it, and so does one that was drawn ahead: it shows in the frame it is asked for.
export function PageStack({ tabs, table, children }: PageStackProps): ReactElement {
  const path = usePath()
  const [visited, setVisited] = useState<string[]>([])
  const isTab = path in tabs
  if (isTab && !visited.includes(path)) setVisited([...visited, path])
  const below = useRef<HTMLDivElement>(null)

  const nextTab = Object.keys(tabs).find((tab) => !visited.includes(tab))
  // the other tabs are drawn behind this page while the phone has nothing to do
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
