'use client'
import { type ReactElement, type ReactNode, useEffect, useLayoutEffect, useRef } from 'react'
import { useApp } from '@/page/app/useApp'
import { useWide } from '@/page/app/useWide'
import { heightsIn, OVERLAP, type PanelSize } from './heights'
import { PanelMotion } from './PanelMotion'
import { useNeeded } from './useNeeded'
import { useScreenHeight } from './useScreenHeight'

export interface Room {
  /** px from the top that the panel leaves free when it is down */
  height: number
  /** px at the bottom that it covers */
  covered: number
}

interface LayoutProps {
  size: PanelSize
  isUp?: boolean
  /** without it there is nothing more to pull up, and no handle */
  onUp?: ((isUp: boolean) => void) | undefined
  /** fills the room it is given */
  picture: (room: Room) => ReactNode
  /** over the picture, at its top */
  over?: ReactNode
  /** the main button; without one the content goes down to the bar */
  foot?: ReactNode
  children: ReactNode
}

// Every activity and every moment of it: a picture above, one panel below, and the main button always at the same place.
export function Layout(props: LayoutProps): ReactElement {
  const { size, isUp = false, onUp, picture, over, foot, children } = props
  const { t } = useApp()
  const isWide = useWide()
  const page = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLElement>(null)
  const bottom = useRef<HTMLDivElement>(null)
  const motion = useRef<PanelMotion | null>(null)
  const latest = useRef(onUp)
  const screen = useScreenHeight(page)
  const { low, high } = heightsIn(screen, size, useNeeded(panel, bottom))
  const shown = isUp ? high : low
  const covered = isWide ? 0 : shown

  useEffect(() => {
    latest.current = onUp
    if (motion.current) motion.current.canPull = !!onUp
  })
  useLayoutEffect(() => {
    if (!page.current || !panel.current || isWide) return
    motion.current = new PanelMotion(page.current, panel.current, (up) => latest.current?.(up))
    const unfollow = motion.current.follow()
    return () => {
      unfollow()
      motion.current = null
    }
  }, [isWide])
  const placed = useRef(false)
  useLayoutEffect(() => {
    motion.current?.place(isUp, high - low, !placed.current)
    placed.current = true
  }, [isUp, high, low, isWide])

  // a drawing gets the room over the lower panel and is moved from there, a map is told what is covered
  const rest = { height: screen - (isWide ? 0 : low - OVERLAP), covered }
  return (
    <div ref={page} className="act" style={{ '--high': `${high}px`, '--shown': `${covered}px` }}>
      <div className="act-picture">{picture(rest)}</div>
      {over}
      <section ref={panel} className={isUp || isWide ? 'act-panel up' : 'act-panel'}>
        {!isWide && onUp && (
          <button
            type="button"
            className="act-grab"
            aria-label={t(isUp ? 'act.panel.less' : 'act.panel.more')}
            aria-expanded={isUp}
            onClick={() => onUp(!isUp)}
          />
        )}
        <div className={foot ? 'act-body' : 'act-body free'}>{children}</div>
      </section>
      {foot ? (
        <div ref={bottom} className="act-foot">
          {foot}
        </div>
      ) : (
        <div ref={bottom} className="act-under" />
      )}
    </div>
  )
}
