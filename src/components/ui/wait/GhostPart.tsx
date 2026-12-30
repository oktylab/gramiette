import { type ReactElement, useLayoutEffect, useRef } from 'react'
import { fadeOut } from '@/page/wait/fade'
import type { Part } from '@/page/wait/look'
import { styleOf } from '@/page/wait/styleOf'
import { withMark } from './withMark'

interface GhostPartProps {
  part: Part
  onLeave: (isSeen: boolean) => void
}

// The real thing without its data. It cannot be touched or heard.
export function GhostPart({ part, onLeave }: GhostPartProps): ReactElement {
  const { tag, className, style, height, html } = part
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- it was one of the page
  const Tag = tag as 'div'
  const inside = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const shape = inside.current
    return () => {
      if (shape) onLeave(fadeOut(shape))
    }
  }, [onLeave])
  return (
    <Tag
      ref={inside}
      aria-hidden
      inert
      data-ghost=""
      className={`${className} ghost`}
      style={{ ...styleOf(style), ...(height && { height }) }}
      dangerouslySetInnerHTML={{ __html: withMark(html) }}
    />
  )
}
