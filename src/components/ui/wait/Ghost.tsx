import { type ReactElement, use, useLayoutEffect, useState } from 'react'
import { answers } from '@/page/api/cache/answers'
import { circumstances } from '@/page/wait/circumstances'
import { looks } from '@/page/wait/looks'
import { GhostPart } from './GhostPart'
import { UNKNOWN } from './Ghost.const'

interface GhostProps {
  name: string | null
  isInside: boolean
  onWait: (isWaiting: boolean) => void
  /** whether it was there long enough to be seen */
  onLeave: (isSeen: boolean) => void
}

// The look of a place without what is in it. One that nobody has seen yet cannot say how large it will be, so the place
// around it waits instead, and the outermost shows the logo alone.
export function Ghost({ name, isInside, onWait, onLeave }: GhostProps): ReactElement {
  const [known] = useState(() => (name ? looks.get(name, typeof window === 'undefined' ? '' : circumstances()) : null))
  if (!known && isInside && typeof window !== 'undefined') use(answers.next())
  useLayoutEffect(() => {
    onWait(true)
    return () => onWait(false)
  }, [onWait])
  const parts = known ?? UNKNOWN
  return (
    <>
      {parts.map((part, i) => (
        <GhostPart key={i} part={part} onLeave={onLeave} />
      ))}
    </>
  )
}
