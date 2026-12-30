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
  seenRef: RefObject<boolean>
  children: ReactNode
}

export function There({ name, isCopy, seenRef, children }: ThereProps): ReactElement {
  const inside = useRef<FragmentInstance>(null)
  useLayoutEffect(() => {
    const isSoft = seenRef.current
    seenRef.current = false
    return inside.current ? learnLook(inside.current, isCopy ? null : name, isSoft) : undefined
  }, [name, isCopy, seenRef])
  if (typeof window === 'undefined')
    return createElement('wait-place', isCopy ? { 'data-copy': name } : { name }, children)
  return <Fragment ref={inside}>{children}</Fragment>
}
