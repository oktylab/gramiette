'use client'
import type { ReactElement, ReactNode } from 'react'
import { useApp } from '@/page/app/useApp'
import { useWide } from '@/page/app/useWide'
import { OVERLAP, type PanelSize } from './heights'
import { usePanelMotion } from './usePanelMotion'
import { usePanelSize } from './usePanelSize'
import { usePanelStops } from './usePanelStops'

export interface Room {
  /** px from the top that the panel leaves free as it stands at first */
  height: number
  /** px at the bottom that it covers */
  covered: number
}

interface LayoutProps {
  size: PanelSize
  isUp?: boolean
  /** without it there is nothing more to pull up */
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
  // a way that is edited needs the width, and little height: there the panel is under the map on every screen
  const isWide = useWide() && size !== 'editing'
  const { page, panel, bottom, screen, heights } = usePanelSize(size)
  const { stops, stop, goTo, tap, isMore } = usePanelStops(heights, isUp, onUp)
  const covered = isWide ? 0 : heights[stop]
  usePanelMotion({ page, panel, heights, stops, stop, onStop: goTo })

  // a drawing gets the room over the lower panel and is moved from there, a map is told what is covered
  const rest = { height: screen - (isWide ? 0 : heights.half - OVERLAP), covered }
  return (
    <div
      ref={page}
      className="act"
      style={{ '--high': `${heights.up}px`, '--shown': `${covered}px`, '--over': `${isWide ? 0 : heights.up}px` }}
    >
      {/* what is written on the picture stands on the panel and moves with it */}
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
