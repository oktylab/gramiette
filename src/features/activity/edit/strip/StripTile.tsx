import type { ReactElement } from 'react'
import { Icon } from '@/components/ui'
import { inkAlong } from '@/features/activity/map/line/levelInks'
import { useWayInk } from '@/features/activity/map/way/ink/useWayInk'
import type { SavedWay } from '@/features/activity/parts/useParts'
import { clockText } from '@/page/format/clockText'
import type { Laid } from './stripOf'
import { SHORT } from './StripTile.const'
import type { Tile } from '@/features/activity/edit/tiles/tilesOf'

interface StripTileProps {
  laid: Laid
  way: SavedWay
  /** what somebody would call it */
  name: string
  clock: (from: number, to?: number) => string
  isChosen: boolean
  onChoose: (tile: Tile) => void
}

// One part of the way: how long it was, in the colour its line has on the map. What the phone was not sure of has the
// pale ground and the dots that it has there, and what was removed is struck out.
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
