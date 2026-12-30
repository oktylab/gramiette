import { type ReactElement, useLayoutEffect, useRef } from 'react'
import { MARK } from '@/config/mark'
import { fadeOut } from '@/page/wait/fade'
import { type Part, styleOf } from '@/page/wait/shapes'

const PLACE = '<span class="waitmark"></span>'

const VIEW = '12 10 232 232'

const [first, second, third, needle] = MARK

const BESIDE = [first, second, third].map(({ path, strength }) => `<path d="${path}" fill-opacity="${strength}"/>`)

const WAIT_MARK =
  `<span class="waitmark"><svg viewBox="${VIEW}">${BESIDE.join('')}</svg>` +
  `<svg viewBox="${VIEW}"><path d="${needle.path}"/></svg></span>`

interface GhostPartProps {
  part: Part
  onLeave: (isSeen: boolean) => void
}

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

const withMark = (html: string): string => (html ? html.replace(PLACE, WAIT_MARK) : WAIT_MARK)
