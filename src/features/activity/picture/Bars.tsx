import type { ReactElement, ReactNode } from 'react'
import type { BarGroup } from './barGroups'

interface BarsProps {
  groups: (BarGroup & { name?: ReactNode; isQuiet?: boolean })[]
  label: (value: number, group: BarGroup) => string
  /** what stands over the bars of the last time while nothing was done yet */
  labelsLast?: boolean
}

// A bar for each set or round, as high as its weight, its count or its time. Pale is the last time, ink is now.
export function Bars({ groups, label, labelsLast }: BarsProps): ReactElement {
  // weights share one height, so that a heavy exercise looks heavier than a light one
  const top = (unit: BarGroup['unit']): number =>
    Math.max(
      1,
      ...groups.filter((g) => g.unit === unit).flatMap(({ bars }) => bars.flatMap(({ was, is }) => [was, is ?? 0])),
    )
  return (
    <div className="act-bars">
      {groups.map((group) => {
        const share = (value: number): string => `${(value / top(group.unit)) * 100}%`
        return (
          <div key={group.key} className={group.isQuiet ? 'act-group quiet' : 'act-group'}>
            <div className="act-cols">
              {group.bars.map(({ was, is }, i) => {
                const said = is || (labelsLast && was) || 0
                return (
                  <span key={i}>
                    <i style={{ height: share(was) }} />
                    {is !== null && <b style={{ height: share(is) }} />}
                    {!!said && <em style={{ bottom: share(is ?? was) }}>{label(said, group)}</em>}
                  </span>
                )
              })}
            </div>
            {group.name && <small>{group.name}</small>}
          </div>
        )
      })}
    </div>
  )
}
