import { useEffect, useState } from 'react'

// Less than this is a bar of the browser that comes and goes.
const KEYBOARD_PX = 120

// Whether the keyboard of the phone is up. The app gets shorter by it, a page in a browser is only covered: what can be
// seen shrinks in both.
export function useKeyboard(): boolean {
  const [isUp, setUp] = useState(false)
  useEffect(() => {
    const seen = window.visualViewport
    if (!seen) return
    let width = window.innerWidth
    let tallest = 0
    const read = (): void => {
      const height = seen.height * seen.scale
      // turned on its side it has another height
      if (window.innerWidth !== width) tallest = 0
      width = window.innerWidth
      tallest = Math.max(tallest, height)
      setUp(tallest - height > KEYBOARD_PX)
    }
    read()
    seen.addEventListener('resize', read)
    return () => seen.removeEventListener('resize', read)
  }, [])
  return isUp
}
