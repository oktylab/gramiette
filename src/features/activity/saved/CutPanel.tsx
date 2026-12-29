'use client'
import type { ReactElement, ReactNode } from 'react'
import { useWay } from '@/components/activity'
import { activities } from '@/contracts/activities'
import type { Track } from '@/domain/activity'
import type { Stretch } from '@/features/activity/map/wayLines'
import { Numbers } from '@/features/activity/live/Numbers'
import { Layout, type Room } from '@/features/activity/panel/Layout'
import { ask } from '@/page/api/ask'
import { useChange } from '@/page/api/useChange'
import { useApp } from '@/page/app/useApp'
import { clockText } from '@/page/format/clockText'
import { metresAlong } from '@/rules/activity/distance'

interface CutPanelProps {
  id: string
  track: Track
  kept: Stretch
  onKept: (kept: Stretch) => void
  /** cut or left */
  onEnd: () => void
  picture: (room: Room) => ReactNode
}

// The map stays, with what goes in grey. Two sliders, one for each end.
export function CutPanel({ id, track, kept, onKept, onEnd, picture }: CutPanelProps): ReactElement {
  const { t } = useApp()
  const way = useWay()
  const change = useChange()
  const along = metresAlong(track)
  const last = track.t.length - 1
  const { from, to } = kept
  const isWhole = from === 0 && to === last

  async function cut(): Promise<void> {
    const { item } = await ask(activities.get, { params: { id } })
    const { kcal: _kcal, ...before } = item
    const body = { from: track.t[from] ?? 0, to: track.t[to] ?? 0 }
    const isCut = await change({
      changed: activities,
      work: () => ask(activities.cut, { params: { id }, body }),
      done: t('act.cut.done'),
      icon: 'scissors',
      undo: () => ask(activities.putBack, { body: before }),
    })
    if (isCut) onEnd()
  }
  const slider = (label: string, value: number, onSlide: (value: number) => void): ReactElement => (
    <label className="act-slide">
      <span>{label}</span>
      <input
        type="range"
        min={0}
        max={last}
        value={value}
        aria-valuetext={clockText(track.t[value] ?? 0)}
        onChange={({ target }) => onSlide(Number(target.value))}
      />
    </label>
  )
  return (
    <Layout
      size="cut"
      isUp={false}
      onUp={() => undefined}
      picture={picture}
      foot={
        <div className="act-duo">
          <button type="button" className="act-main soft" onClick={onEnd}>
            {t('common.cancel')}
          </button>
          <button type="button" className="act-main" disabled={isWhole} onClick={() => void cut()}>
            {t('act.cut.go')}
          </button>
        </div>
      }
    >
      <Numbers
        main={way.distance((along[to] ?? 0) - (along[from] ?? 0), 2)}
        unit={way.unit}
        second={clockText((track.t[to] ?? 0) - (track.t[from] ?? 0))}
      />
      {slider(t('act.cut.start'), from, (next) => onKept({ from: Math.min(next, to - 1), to }))}
      {slider(t('act.cut.end'), to, (next) => onKept({ from, to: Math.max(next, from + 1) }))}
    </Layout>
  )
}
