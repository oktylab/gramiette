'use client'
import { type ReactElement, useEffect, useMemo, useState } from 'react'
import { useBox } from '@/components/charts/plot/useBox'
import { useClock } from '@/features/activity/parts/useClock'
import type { SavedWay } from '@/features/activity/parts/useParts'
import { useApp } from '@/page/app/useApp'
import { reducedMotion } from '@/page/app/look/LessMotion'
import { pulledStrip } from './pulledStrip'
import { ASIDE, SIDES } from './Strip.const'
import { type Pull, reachOf } from '@/features/activity/edit/tiles/pullEnd'
import type { Side } from '@/features/activity/edit/tiles/saidOn'
import { StripAdd } from './StripAdd'
import { StripEnd } from './StripEnd'
import { idAt, stripOf } from './stripOf'
import { StripTile } from './StripTile'
import { StripWhen } from './StripWhen'
import { ownOf } from '@/features/activity/edit/tiles/addedOn'
import { tileName } from '@/features/activity/edit/tiles/tileName'
import type { Editing } from '@/features/activity/edit/useEditing'

interface StripProps {
  way: SavedWay
  editing: Editing
}

// The way from its beginning to its end, one thin bar in the colours it has on the map. The chosen part is in a frame whose
// ends are pulled, as those of a film.
export function Strip({ way, editing }: StripProps): ReactElement {
  const { t } = useApp()
  const clock = useClock(way)
  const { tiles, tile, marked, choose, hold, pull, time, add } = editing
  const { moments: times, kind } = way
  const own = ownOf(way.fixes)
  const [ref, { width: room }] = useBox()
  const [pulled, setPulled] = useState<Pull | null>(null)
  const strip = useMemo(() => stripOf(tiles, room - ASIDE), [tiles, room])
  const shown = pulled ? pulledStrip(strip, pulled, times) : strip
  const chosen = shown.find(({ tile: one }) => one === tile)
  const end = strip.at(-1)
  const [left, width] = [chosen?.left ?? 0, chosen?.width ?? 0]

  // chosen on the map, it may lie outside of what is seen here
  useEffect(() => {
    const box = ref.current
    if (!box || !width || pulled) return
    const isSeen = left >= box.scrollLeft && left + width <= box.scrollLeft + box.clientWidth - ASIDE
    const behavior = reducedMotion() ? 'auto' : 'smooth'
    if (!isSeen) box.scrollTo({ left: left - (box.clientWidth - ASIDE - width) / 2, behavior })
  }, [ref, left, width, pulled])

  function pullTo(side: Side, x: number): void {
    const reach = tile && reachOf(tiles, tile, { side, own })
    if (!reach) return
    const id = Math.min(reach[1], Math.max(reach[0], idAt(strip, x, times)))
    setPulled({ tile, side, id })
    hold({ tile, side, id })
  }
  // the ends lie over the parts beside, which can be meant as well
  function tapped(x: number): void {
    const under = strip.findLast((laid) => laid.left <= x)
    if (under && under.tile !== tile) choose(under.tile)
  }
  function letGo(): void {
    if (pulled) pull(pulled)
    setPulled(null)
    hold(null)
  }

  return (
    <div ref={ref} className="edit-strip">
      <div style={{ width: end ? end.left + end.width : 0 }} data-held={pulled ? '' : undefined}>
        {SIDES.map((side) => add[side] && <StripAdd key={side} side={side} onAdd={add[side]} />)}
        {shown.map((laid, i) => (
          <StripTile
            key={i}
            {...{ laid, way, clock }}
            name={t(tileName(laid.tile.name, kind))}
            isChosen={laid.tile === tile}
            onChoose={choose}
          />
        ))}
        {chosen && <span className="edit-frame" style={{ left, width }} />}
        {tile && chosen && end && (
          <StripWhen
            {...{ way, tile }}
            ends={marked ?? tile}
            onTime={time}
            at={(100 * (left + width / 2)) / (end.left + end.width)}
          />
        )}
        {tile &&
          chosen &&
          SIDES.filter((side) => reachOf(tiles, tile, { side, own })).map((side) => (
            <StripEnd
              key={side}
              side={side}
              x={side === 'from' ? left : left + width}
              label={t(side === 'from' ? 'act.edit.begin' : 'act.edit.end')}
              onPull={(x) => pullTo(side, x)}
              onDone={letGo}
              onTap={tapped}
            />
          ))}
      </div>
    </div>
  )
}
