import { type RefObject, useEffect, useLayoutEffect, useRef } from 'react'
import { shellLogHeight } from '@/frontend/features/shell/services/ShellLogHeight'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useShellLogHeight(isShown: boolean): RefObject<HTMLButtonElement | null> {
  const handle = useRef<HTMLButtonElement>(null)
  useLayoutEffect(() => {
    shellLogHeight.show(isShown)
    return () => shellLogHeight.show(false)
  }, [isShown])
  useEffect(() => (handle.current ? shellLogHeight.follow(handle.current) : undefined), [])
  return handle
}
