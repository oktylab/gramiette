import { useEffect } from 'react'
import { useAppPath } from '@/frontend/hooks/app/useAppPath'
import { shellHeading } from '@/frontend/features/shell/services/shellHeading'
import { shellTitle } from '@/frontend/features/shell/utils/shellTitle'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ShellDocTitleProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ShellDocTitle(_props: ShellDocTitleProps): null {
  const path = useAppPath()
  useEffect(() => {
    const follow = (): void => {
      const title = shellTitle(shellHeading(path))
      if (document.title !== title) document.title = title
    }
    follow()
    const observer = new MutationObserver(follow)
    observer.observe(document.body, { childList: true, subtree: true, characterData: true })
    return () => observer.disconnect()
  }, [path])
  return null
}
