'use client'

import { useQueryClient } from '@tanstack/react-query'
import { Activity, type ReactElement, type ReactNode, useEffect, useRef, useState } from 'react'
import { shellPageLayers } from '@/frontend/features/shell/services/ShellPageLayers'
import { shellScreenTable } from '@/frontend/features/shell/services/ShellScreenTable'
import { shellSystemBack } from '@/frontend/features/shell/services/ShellSystemBack'
import { useAppPath } from '@/frontend/hooks/app/useAppPath'
import { ShellPageFrame } from './ShellPageFrame'
import { ShellPageBody } from './ShellPageBody'
import { queryOnQuiet } from '@/frontend/services/query/queryOnQuiet'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ShellPageStackProps {
  children: ReactNode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ShellPageStack({ children }: ShellPageStackProps): ReactElement {
  const path = useAppPath()
  const client = useQueryClient()
  const [visited, setVisited] = useState<string[]>([])
  const isTab = path in shellScreenTable.tabs
  if (isTab && !visited.includes(path)) setVisited([...visited, path])
  const below = useRef<HTMLDivElement>(null)
  const nextTab = Object.keys(shellScreenTable.tabs).find((tab) => !visited.includes(tab))

  useEffect(
    () =>
      nextTab
        ? queryOnQuiet(client, () => setVisited((before) => [...before, nextTab]))
        : shellScreenTable.readAhead(client),
    [nextTab, client],
  )
  useEffect(() => shellSystemBack.tell(), [path])
  useEffect(() => (below.current ? shellPageLayers.start(below.current) : undefined), [])

  return (
    <>
      <main>
        {(isTab ? visited : [...visited, path]).map((page) => (
          <Activity key={page} mode={page === path ? 'visible' : 'hidden'}>
            <ShellPageFrame path={page}>
              <ShellPageBody path={page}>{children}</ShellPageBody>
            </ShellPageFrame>
          </Activity>
        ))}
      </main>
      <div ref={below} />
    </>
  )
}
