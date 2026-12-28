'use client'
import { useEffect } from 'react'
import { titleFor } from './titleFor'

// The title of the document follows the heading of the screen, so that a screen reader says where one is.
export function DocTitle(): null {
  useEffect(() => {
    const follow = (): void => {
      const title = titleFor(document.querySelector('main h1')?.textContent)
      if (document.title !== title) document.title = title
    }
    follow()
    const observer = new MutationObserver(follow)
    observer.observe(document.body, { childList: true, subtree: true, characterData: true })
    return () => observer.disconnect()
  }, [])
  return null
}
