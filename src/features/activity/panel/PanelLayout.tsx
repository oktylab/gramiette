'use client'
import { type ReactElement, type ReactNode, type RefObject, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useApp } from '@/page/app/useApp'
import { useWide } from '@/page/app/useWide'
import { PanelMotion } from './PanelMotion'
import { heightsIn, type PanelHeights, type PanelSize, type PanelStop } from './panelStops'

const OVERLAP = 30

const HANDLE = 20

const USUAL = 844

export interface Room {
  height: number
  covered: number
}

interface LayoutProps {
  size: PanelSize
  isUp?: boolean
  onUp?: ((isUp: boolean) => void) | undefined
  picture: (room: Room) => ReactNode
  over?: ReactNode
  foot?: ReactNode
  children: ReactNode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function PanelLayout(props: LayoutProps): ReactElement {
  const { size, isUp = false, onUp, picture, over, foot, children } = props
  const { t } = useApp()
  const isWide = useWide() && size !== 'editing'
  const { page, panel, bottom, screen, heights } = usePanelSize(size)
  const { stops, stop, goTo, tap, isMore } = usePanelStops(heights, isUp, onUp)
  const covered = isWide ? 0 : heights[stop]
  usePanelMotion({ page, panel, heights, stops, stop, onStop: goTo })

  const rest = { height: screen - (isWide ? 0 : heights.half - OVERLAP), covered }
  return (
    <div
      ref={page}
      className="act"
      style={{ '--high': `${heights.up}px`, '--shown': `${covered}px`, '--over': `${isWide ? 0 : heights.up}px` }}
    >
      <div className="act-picture" data-picture>
        {picture(rest)}
      </div>
      {over}
      <section ref={panel} className={isUp || isWide ? 'act-panel up' : 'act-panel'} data-size={size}>
        {!isWide && stops.length > 1 && (
          <button
            type="button"
            className="act-grab"
            aria-label={t(isMore ? 'act.panel.more' : 'act.panel.less')}
            aria-expanded={!isMore}
            onClick={tap}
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

interface MovedPanel {
  page: RefObject<HTMLElement | null>
  panel: RefObject<HTMLElement | null>
  heights: PanelHeights
  stops: PanelStop[]
  stop: PanelStop
  onStop: (stop: PanelStop) => void
}

interface Needed {
  half: number
  down: number
}

interface PanelOnPage {
  page: RefObject<HTMLDivElement | null>
  panel: RefObject<HTMLElement | null>
  bottom: RefObject<HTMLDivElement | null>
  screen: number
  heights: PanelHeights
}

interface PanelStops {
  stops: PanelStop[]
  stop: PanelStop
  goTo: (stop: PanelStop) => void
  tap: () => void
  isMore: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function usePanelMotion({ page, panel, heights, stops, stop, onStop }: MovedPanel): void {
  const isWide = useWide()
  const motion = useRef<PanelMotion | null>(null)
  const latest = useRef(onStop)
  const placed = useRef(false)
  const { up, half } = heights
  const at = up - heights[stop]
  const ways = stops.map((one) => `${one}:${up - heights[one]}`).join()

  useEffect(() => {
    latest.current = onStop
  })
  useLayoutEffect(() => {
    if (!page.current || !panel.current || isWide) return
    motion.current = new PanelMotion(page.current, panel.current, (to) => latest.current(to))
    const unfollow = motion.current.follow()
    return () => {
      unfollow()
      motion.current = null
      placed.current = false
    }
  }, [page, panel, isWide])
  useLayoutEffect(() => {
    motion.current?.place(
      at,
      stops.map((one) => ({ stop: one, at: up - heights[one] })),
      !placed.current,
    )
    placed.current = half > 0
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the panel moves when its stops change, not when a height is measured again
  }, [at, ways, isWide])
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function useNeeded(panel: RefObject<HTMLElement | null>, foot: RefObject<HTMLElement | null>, size: PanelSize): Needed {
  const [half, setHalf] = useState(0)
  const [down, setDown] = useState(0)
  useLayoutEffect(() => {
    const [top, bottom] = [panel.current, foot.current]
    if (!top || !bottom) return
    const seen = [...top.querySelectorAll<HTMLElement>('[data-seen]')]
    const measure = (): void => {
      if (!top.getClientRects().length) return
      const ends = seen.map((element) => element.offsetTop + element.offsetHeight)
      setHalf(Math.max(0, ...ends) + bottom.offsetHeight)
      setDown((size === 'ready' ? HANDLE : (ends[0] ?? HANDLE)) + bottom.offsetHeight)
    }
    if (!half) measure()
    const observer = new ResizeObserver(measure)
    for (const element of [bottom, ...seen]) observer.observe(element)
    return () => observer.disconnect()
  })
  return { half, down }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function usePanelSize(size: PanelSize): PanelOnPage {
  const page = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLElement>(null)
  const bottom = useRef<HTMLDivElement>(null)
  const screen = useScreenHeight(page)
  return { page, panel, bottom, screen, heights: heightsIn(screen, size, useNeeded(panel, bottom, size)) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function useScreenHeight(ref: RefObject<HTMLElement | null>): number {
  const [height, setHeight] = useState(USUAL)
  useLayoutEffect(() => {
    const page = ref.current
    if (!page) return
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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function usePanelStops(heights: PanelHeights, isUp: boolean, onUp?: (isUp: boolean) => void): PanelStops {
  const [isDown, setDown] = useState(false)
  const stops: PanelStop[] = onUp ? ['up', 'half'] : ['half']
  if (heights.down < heights.half) stops.push('down')
  const low = isDown && stops.includes('down') ? 'down' : 'half'
  const stop = isUp ? 'up' : low
  const isMore = stop !== stops[0]
  function goTo(next: PanelStop): void {
    setDown(next === 'down')
    if ((next === 'up') !== isUp) onUp?.(next === 'up')
  }
  return { stops, stop, goTo, isMore, tap: () => goTo(stops[stops.indexOf(stop) + (isMore ? -1 : 1)] ?? 'half') }
}
