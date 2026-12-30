import { type RefObject, useLayoutEffect, useState } from 'react'
import { USUAL } from './useScreenHeight.const'

// The height of the page, which changes when the phone is turned.
export function useScreenHeight(ref: RefObject<HTMLElement | null>): number {
  const [height, setHeight] = useState(USUAL)
  useLayoutEffect(() => {
    const page = ref.current
    if (!page) return
    // a page that is hidden has none, and keeps the last one
    const measure = (): void => {
      if (page.clientHeight) setHeight(page.clientHeight)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(page)
    return () => observer.disconnect()
  }, [ref])
  return height
}
