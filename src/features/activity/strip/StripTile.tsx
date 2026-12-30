import type { ReactElement } from 'react'
import { Icon } from '@/components/ui'
import { useWayInk } from '@/features/activity/line/useWayInk'
import type { Tile } from '@/features/activity/tiles/tiles'
import type { SavedWay } from '@/features/activity/way/useSavedWay'
import { clockText } from '@/page/format/clockText'
import { inkAlong } from '@/rules/map/ink'
import type { Laid } from './stripOf'

const SHORT = 4

interface StripTileProps {
  laid: Laid
  way: SavedWay
  name: string
  clock: (from: number, to?: number) => string
  isChosen: boolean
  onChoose: (tile: Tile) => void
}

export function StripTile({ laid, way, name, clock, isChosen, onChoose }: StripTileProps): ReactElement {
  const ink = useWayInk()
  const { tile, seconds, left, width } = laid
  const { is, from, to, began, ended } = tile
  const [start = 0, end = 0] = [way.parts[0]?.began, way.parts.at(-1)?.ended]
  const all = Math.max(1, end - start)
  const [first, last] = [inkAlong(ink, (began - start) / all), inkAlong(ink, (ended - start) / all)]
  const grounds = { go: `linear-gradient(90deg, ${first}, ${last})`, stop: ink.stop, guess: undefined, out: undefined }
  const lasted = clockText(seconds)
  return (
    <button
      type="button"
      className="edit-tile num"
      data-is={is}
      aria-pressed={isChosen}
      aria-label={`${name}, ${clock(from, to)}`}
      data-name={tile.name}
      style={{ left, width, '--ground': grounds[is], '--edge': first, ...(is === 'go' && { color: ink.halo }) }}
      onClick={() => onChoose(tile)}
    >
      {is === 'guess' && <i />}
      {tile.name === 'pause' && <Icon name="pause" />}
      <small data-long={lasted.length > SHORT ? '' : undefined}>{lasted}</small>
      {is === 'guess' && <i />}
    </button>
  )
}
