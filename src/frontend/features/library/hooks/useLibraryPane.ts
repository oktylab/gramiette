import { useEffect, useState } from 'react'
import { openPage } from '@/frontend/services/navigation/navigationOpenPage'
import { useUiWide } from '@/frontend/hooks/ui/useUiWide'
import { navigationLayers } from '@/frontend/services/navigation/NavigationLayers'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Pane {
  id: string | null
  open: (id: string) => void
  close: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useLibraryPane(pageOf: (id: string) => string): Pane {
  const isWide = useUiWide()
  const [chosen, setChosen] = useState<string | null>(null)
  const id = isWide ? chosen : null
  const isOpen = id !== null
  useEffect(() => (isOpen ? navigationLayers.add(() => setChosen(null)) : undefined), [isOpen])
  return {
    id,
    open: (next) => (isWide ? setChosen(next) : openPage(pageOf(next))),
    close: () => setChosen(null),
  }
}
