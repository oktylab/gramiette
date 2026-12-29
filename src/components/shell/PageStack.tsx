import { usePathname, useSearchParams } from 'next/navigation'
import { Activity, type ComponentType, type ReactElement, type ReactNode, useEffect, useRef, useState } from 'react'
import { pageLayers } from '@/page/gestures/pages/PageLayers'
import { tellSystemBack } from '@/page/gestures/pages/systemBack'
import { tabViews } from '@/page/gestures/pages/tabs'
import { PageFrame } from './PageFrame'

interface PageStackProps {
  /** the screens of the tabs, by their path */
  tabs: Record<string, ComponentType>
  /** any other page */
  children: ReactNode
}

// One page at a time, each in a frame of its own that moves. A tab that was visited stays, hidden, with what was typed,
// opened and scrolled in it, and shows in the same frame it is asked for.
export function PageStack({ tabs, children }: PageStackProps): ReactElement {
  const path = usePathname()
  const query = useSearchParams().toString()
  const [visited, setVisited] = useState<string[]>([])
  const isTab = path in tabs
  if (isTab && !visited.includes(path)) setVisited([...visited, path])
  const below = useRef<HTMLDivElement>(null)

  useEffect(() => tabViews.remember(path, query), [path, query])
  useEffect(tellSystemBack, [path])
  useEffect(() => (below.current ? pageLayers.start(below.current) : undefined), [])

  return (
    <>
      <main className="app app-stack">
        {(isTab ? visited : [...visited, path]).map((page) => {
          const Tab = tabs[page]
          return (
            <Activity key={page} mode={page === path ? 'visible' : 'hidden'}>
              <PageFrame path={page}>{Tab ? <Tab /> : children}</PageFrame>
            </Activity>
          )
        })}
      </main>
      <div className="page-layers" ref={below} />
    </>
  )
}
