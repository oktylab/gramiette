'use client'
import { type ReactElement, useRef, useState } from 'react'
import { LIVE } from '@/config/activity'
import { clamp } from '@/domain/numbers'
import { inkAlong } from '@/features/activity/map/line/levelInks'
import { useWayInk } from '@/features/activity/map/way/ink/useWayInk'
import type { Stretch } from '@/features/activity/map/way/lines/wayLines'
import { useApp } from '@/page/app/useApp'
import type { Profile } from '@/rules/activity/profile'
import { barsOver } from './barsOver'
import { AROUND, COUNT } from './PartStrip.const'
import { StripEnd } from './StripEnd'
import type { SavedWay } from '@/features/activity/parts/useParts'

interface PartStripProps {
  way: SavedWay
  profile: Profile
  stretch: Stretch
  clock: (id: number) => string
  onTrim: (stretch: Stretch) => void
}

interface Seen {
  from: number
  to: number
}

// The strip of the recording, around the stretch that is looked at. Its two ends are pulled along it, as those of a film.
export function PartStrip({ way, profile, stretch, clock, onTrim }: PartStripProps): ReactElement {
  const { t } = useApp()
  const ink = useWayInk()
  const strip = useRef<HTMLDivElement>(null)
  // while an end is pulled, what is seen stands still under the finger
  const [held, setHeld] = useState<Seen | null>(null)
  const { t: times } = way.fixes
  const last = times.length - 1
  const [began, ended, all] = [times[stretch.from] ?? 0, times[stretch.to] ?? 0, times[last] ?? 0]
  const room = Math.max(AROUND.least, (ended - began) * AROUND.share)
  const { from, to } = held ?? { from: Math.max(0, began - room), to: Math.min(all, ended + room) }
  const bars = barsOver({ track: way.track, along: profile.along, parts: way.parts }, from, to, COUNT)
  const most = Math.max(LIVE.barFull, ...bars.map(({ kmh }) => kmh))
  const shareOf = (seconds: number): number => clamp((seconds - from) / Math.max(1, to - from), 0, 1)
  const [left, right] = [shareOf(began), shareOf(ended)]

  function pull(end: keyof Stretch, share: number): void {
    const seconds = from + share * (to - from)
    const next = times.findIndex((time) => time >= seconds)
    const id = next < 0 ? last : next
    onTrim(
      end === 'from'
        ? { ...stretch, from: Math.min(id, stretch.to - 1) }
        : { ...stretch, to: Math.max(id, stretch.from + 1) },
    )
  }
  const ends = { strip, onHold: (isHeld: boolean) => setHeld(isHeld ? { from, to } : null) }

  return (
    <div className="part-strip">
      <div ref={strip} className="act-strip" aria-hidden="true">
        {bars.map(({ is, kmh, share }, i) => (
          <i
            key={i}
            data-is={is}
            data-out={(i + 0.5) / COUNT < left || (i + 0.5) / COUNT > right ? '' : undefined}
            style={{
              color: is === 'still' ? ink.stop : inkAlong(ink, share),
              ...(kmh && { height: `${(kmh / most) * 100}%` }),
            }}
          />
        ))}
      </div>
      <span className="part-frame" style={{ left: `${left * 100}%`, right: `${(1 - right) * 100}%` }} />
      <StripEnd
        {...ends}
        share={left}
        side="from"
        label={t('act.part.begin')}
        onPull={(share) => pull('from', share)}
      />
      <StripEnd {...ends} share={right} side="to" label={t('act.part.end')} onPull={(share) => pull('to', share)} />
      <p className="part-times num" aria-hidden="true">
        <span style={{ left: `max(2.4rem - 14px, ${left * 100}%)` }}>{clock(stretch.from)}</span>
        <span style={{ left: `min(100% - 2.4rem + 14px, ${right * 100}%)` }}>{clock(stretch.to)}</span>
      </p>
    </div>
  )
}
