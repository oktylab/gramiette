'use client'

import { useQueryClient } from '@tanstack/react-query'
import { Activity, type ReactElement, type ReactNode, use, useEffect, useRef, useState } from 'react'
import { shellPageLayers } from '@/frontend/features/shell/services/ShellPageLayers'
import { shellScreenTable } from '@/frontend/features/shell/services/ShellScreenTable'
import { shellSystemBack } from '@/frontend/features/shell/services/ShellSystemBack'
import { type AppAddress, AppAddressContext } from '@/frontend/hooks/app/useAppPath'
import { ShellPageFrame } from './ShellPageFrame'
import { ShellPageBody } from './ShellPageBody'
import { queryOnQuiet } from '@/frontend/services/query/queryOnQuiet'
import { uiPieces } from '@/frontend/services/ui/UiPieces'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ShellPageStackProps {
  children: ReactNode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ShellPageStack({ children }: ShellPageStackProps): ReactElement {
  const address = use(AppAddressContext)
  const { path, behind } = address
  const client = useQueryClient()
  const [visited, setVisited] = useState<string[]>([])
  const [seenAt, setSeenAt] = useState<Partial<Record<string, AppAddress>>>({})
  if (seenAt[path] !== address) setSeenAt({ ...seenAt, [path]: address })
  const isTab = path in shellScreenTable.tabs
  const deeper = [...behind.filter((page) => page !== path), path].filter((page) => !(page in shellScreenTable.tabs))
  if (isTab && !visited.includes(path)) setVisited([...visited, path])
  const below = useRef<HTMLDivElement>(null)
  const nextTab = Object.keys(shellScreenTable.tabs).find((tab) => !visited.includes(tab))

  useEffect(
    () =>
      nextTab
        ? queryOnQuiet(client, () => {
            uiPieces.loadAhead()
            setVisited((before) => [...before, nextTab])
          })
        : shellScreenTable.readAhead(client),
    [nextTab, client],
  )
  useEffect(() => shellSystemBack.tell(), [path])
  useEffect(() => (below.current ? shellPageLayers.start(below.current) : undefined), [])

  return (
    <>
      <main>
        {[...visited, ...deeper].map((page) => (
          <Activity key={page} mode={page === path ? 'visible' : 'hidden'}>
            <AppAddressContext value={seenAt[page] ?? { path: page, query: '', behind: [] }}>
              <ShellPageFrame path={page}>
                <ShellPageBody path={page}>{children}</ShellPageBody>
              </ShellPageFrame>
            </AppAddressContext>
          </Activity>
        ))}
      </main>
      <div ref={below} />
    </>
  )
}
