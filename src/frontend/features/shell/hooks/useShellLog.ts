import { type RefObject, useEffect, useRef, useSyncExternalStore } from 'react'
import { shellLogLines, type ShellLogHeard } from '@/frontend/features/shell/services/ShellLogLines'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ShellLog {
  rows: ShellLogHeard[]
  list: RefObject<HTMLDivElement | null>
  follow: (() => void) | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useShellLog(): ShellLog {
  const list = useRef<HTMLDivElement>(null)
  const rows = useSyncExternalStore(shellLogLines.subscribe, shellLogLines.now, shellLogLines.now)
  const isHeld = useSyncExternalStore(shellLogLines.subscribe, shellLogLines.isHeld, shellLogLines.isHeld)
  useEffect(() => shellLogLines.start(), [])
  useEffect(() => (list.current ? shellLogLines.watch(list.current) : undefined), [])
  return { rows, list, follow: isHeld ? shellLogLines.goToEnd : null }
}
