import type { ReactElement } from 'react'
import { Segmented } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { LINE_SHOWS, mapChoices } from '@/page/map/choices'
import { useStoredValue } from '@/page/storage/useStoredValue'
import { Graph } from './Graph'
import { type GraphedWay, useGraph } from './useGraph'

interface WayGraphProps extends GraphedWay {
  /** the place that is read, also seen on the map */
  at: number | null
  onAt: (at: number | null) => void
}

// How the way went on, how fast and how high. What is chosen here is also what the line on the map shows.
export function WayGraph({ at, onAt, ...gone }: WayGraphProps): ReactElement {
  const { t } = useApp()
  const chosen = useStoredValue(mapChoices).line
  // the phone does not always know the height
  const offered = LINE_SHOWS.filter((line) => line !== 'height' || gone.profile.heights)
  const shows = offered.includes(chosen) ? chosen : 'plain'
  const line = useGraph(gone, shows)
  return (
    <section className="act-hill">
      <Segmented
        label={t('act.line')}
        value={shows}
        options={offered.map((value) => ({ value, label: t(`act.line.${value}`) }))}
        onChange={(next) => mapChoices.change({ line: next })}
      />
      <Graph line={line} at={at} onAt={onAt} label={t(`act.line.${shows}`)} />
    </section>
  )
}
