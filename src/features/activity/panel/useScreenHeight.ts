import { type RefObject, useLayoutEffect, useState } from 'react'
import { USUAL } from './useScreenHeight.const'

// The height of the page, which changes when the phone is turned.
export function useScreenHeight(ref: RefObject<HTMLElement | null>): number {
  const [height, setHeight] = useState(USUAL)
  useLayoutEffect(() => {
    const page = ref.current
    if (!page) return
    const measure = (): void => setHeight(page.clientHeight || USUAL)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(page)
    return () => observer.disconnect()
  }, [ref])
  return height
}
