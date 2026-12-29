import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { useWide } from '@/page/app/useWide'
import { openThings } from './pages/openThings'

interface Pane {
  /** what stands beside the list; null on a narrow screen */
  id: string | null
  open: (id: string) => void
  close: () => void
}

// What is chosen in a list: beside it on a wide screen, on a page of its own on a narrow one.
export function usePane(pageOf: (id: string) => string): Pane {
  const router = useRouter()
  const isWide = useWide()
  const [chosen, setChosen] = useState<string | null>(null)
  const id = isWide ? chosen : null
  const isOpen = id !== null
  // Back empties the pane before it leaves the page.
  useEffect(() => (isOpen ? openThings.add(() => setChosen(null)) : undefined), [isOpen])
  return {
    id,
    open: (next) => (isWide ? setChosen(next) : router.push(pageOf(next))),
    close: () => setChosen(null),
  }
}
