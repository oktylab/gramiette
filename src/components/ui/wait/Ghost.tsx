import { type ReactElement, use, useLayoutEffect, useState } from 'react'
import { answers } from '@/page/api/cache/AnswerCache'
import { looks } from '@/page/wait/LookMemory'
import { circumstances, type Part } from '@/page/wait/shapes'
import { GhostPart } from './GhostPart'

const UNKNOWN: Part[] = [{ tag: 'div', className: 'ghost-first', style: '', html: '' }]

interface GhostProps {
  name: string | null
  isInside: boolean
  onWait: (isWaiting: boolean) => void
  onLeave: (isSeen: boolean) => void
}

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
