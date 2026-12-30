import {
  createElement,
  Fragment,
  type FragmentInstance,
  type ReactElement,
  type ReactNode,
  type RefObject,
  useLayoutEffect,
  useRef,
} from 'react'
import { learnLook } from '@/page/wait/learnLook'

interface ThereProps {
  name: string | null
  isCopy: boolean
  /** the shape before it was seen, so this comes softly */
  seenRef: RefObject<boolean>
  children: ReactNode
}

// The real thing. How it looks is learnt while it stands there, for the next time.
export function There({ name, isCopy, seenRef, children }: ThereProps): ReactElement {
  const inside = useRef<FragmentInstance>(null)
  useLayoutEffect(() => {
    const isSoft = seenRef.current
    seenRef.current = false
    return inside.current ? learnLook(inside.current, isCopy ? null : name, isSoft) : undefined
  }, [name, isCopy, seenRef])
  // the samples are drawn without a browser, where nothing can be learnt: there it says where the place is
  if (typeof window === 'undefined')
    return createElement('wait-place', isCopy ? { 'data-copy': name } : { name }, children)
  return <Fragment ref={inside}>{children}</Fragment>
}
