import { useEffect, useState } from 'react'
import { openPage } from '@/page/address/openPage'
import { useWide } from '@/page/app/useWide'
import { openThings } from '@/page/gestures/pages/openThings'

interface Pane {
  id: string | null
  open: (id: string) => void
  close: () => void
}

export function usePane(pageOf: (id: string) => string): Pane {
  const isWide = useWide()
  const [chosen, setChosen] = useState<string | null>(null)
  const id = isWide ? chosen : null
  const isOpen = id !== null
  useEffect(() => (isOpen ? openThings.add(() => setChosen(null)) : undefined), [isOpen])
  return {
    id,
    open: (next) => (isWide ? setChosen(next) : openPage(pageOf(next))),
    close: () => setChosen(null),
  }
}
