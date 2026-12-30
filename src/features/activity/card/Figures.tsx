import type { ReactElement } from 'react'
import { useWay } from '@/components/activity'
import { clockText } from '@/page/format/clockText'

export interface Fact {
  name: string
  value: string
}

interface FiguresProps {
  metres: number
  seconds: number
  facts: Fact[]
  /** metres that do not count yet; not shown where the number beside it would not show them either */
  unsureM?: number
  /** nothing is counted now */
  isQuiet?: boolean
}

// The numbers of the card, at the same place before, during and after a way: how far, how long, and under them the rest.
export function Figures({ metres, seconds, facts, unsureM = 0, isQuiet = false }: FiguresProps): ReactElement {
  const way = useWay()
  const { value, unit } = way.far(metres)
  const more = way.far(unsureM)
  return (
    <div className={isQuiet ? 'act-figures quiet num' : 'act-figures num'} data-seen>
      <div className="act-nums">
        <span>
          <b>{value}</b>
          <small>{unit}</small>
          {unsureM >= (metres < 1000 ? 1 : 10) && <i>{`+${more.value} ${more.unit}`}</i>}
        </span>
        <em>{clockText(seconds)}</em>
      </div>
      <dl className="act-three">
        {facts.map((fact) => (
          <div key={fact.name}>
            <dt>{fact.name}</dt>
            <dd>{fact.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
