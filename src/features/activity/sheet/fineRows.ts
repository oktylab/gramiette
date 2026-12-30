import { MAP_HOUSES, MAP_INK, type MapTheme } from '@/config/map'
import {
  FINE_KEYS,
  FINE_SUBJECTS,
  type FineAmount,
  type FineGroup,
  type FineKey,
  type FineSubject,
  MAP_FINE,
  type MapFine,
} from '@/config/mapFine'
import type { T } from '@/i18n'
import type { MapChoices } from '@/page/atlas/choices'
import type { Fmt } from '@/page/format/makeFormat'
import { inHue } from '@/rules/map/colour'

const WINDS = 8

const APART = 15

const HOUSES = { colour: 0.7, bright: 0.9 }

interface Shown {
  group: FineGroup
  keys: FineKey[]
}

type Hued = (hue: number) => string

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function groupsIn(subject: FineSubject, { is3d, hasNames, hasHouses }: MapChoices): Shown[] {
  const isThere = { '3d': is3d, names: hasNames, solid: is3d && hasHouses }
  const keysOf = (group: FineGroup): FineKey[] =>
    FINE_KEYS.filter((key) => {
      const one = MAP_FINE[key]
      return one.group === group && (!('needs' in one) || isThere[one.needs])
    })
  return FINE_SUBJECTS[subject].map((group) => ({ group, keys: keysOf(group) })).filter(({ keys }) => keys.length)
}

const isSubject = (key: string): key is FineSubject => key in FINE_SUBJECTS

export const subjectsIn = (choices: MapChoices): FineSubject[] =>
  Object.keys(FINE_SUBJECTS)
    .filter(isSubject)
    .filter((subject) => groupsIn(subject, choices).length > 0)

export const isAnyTuned = (fine: MapFine): boolean => FINE_KEYS.some((key) => fine[key] !== MAP_FINE[key].first)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function fineText(
  { unit, step, max, isEndless }: FineAmount,
  value: number,
  fmt: Pick<Fmt, 'num'>,
  t: T,
): string {
  if (isEndless && value >= max) return t('act.map.fine.all')
  const said = fmt.num(value, Number.isInteger(step) ? 0 : 1)
  if (unit === 'compass') return t('act.map.fine.compass').split(' ')[Math.round((value * WINDS) / 360) % WINDS] ?? said
  const turned = `${said}°`
  return {
    percent: `${said}\u00a0%`,
    degrees: turned,
    hue: turned,
    times: `${said}×`,
    px: `${said}\u00a0px`,
    plain: said,
  }[unit]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function huedBy(key: FineKey, theme: MapTheme, fine: MapFine): Hued | null {
  if (MAP_FINE[key].unit !== 'hue') return null
  const { along, stop, unsure } = MAP_INK[theme]
  const [start, middle, end] = along
  const inks: Partial<Record<FineKey, string>> = {
    startHue: start,
    middleHue: middle,
    endHue: end,
    stopHue: stop,
    areaHue: unsure,
  }
  const own = inks[key]
  const look = own ? { colour: fine.wayColour / 100, bright: fine.wayBright / 100 } : HOUSES
  const from = own ? 0 : MAP_HOUSES[theme].from
  return (hue) => inHue(own ?? middle, { hue: from + hue, ...look })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function hueBand(key: FineKey, theme: MapTheme, fine: MapFine): string | undefined {
  const { min, max }: FineAmount = MAP_FINE[key]
  const hued = huedBy(key, theme, fine)
  if (!hued) return undefined
  const colours = Array.from({ length: Math.floor((max - min) / APART) + 1 }, (_, i) => {
    const at = min + i * APART
    return `${hued(at)} ${((100 * (at - min)) / (max - min)).toFixed(1)}%`
  })
  return `linear-gradient(90deg, ${colours.join(', ')})`
}

export const hueNow = (key: FineKey, theme: MapTheme, fine: MapFine): string | undefined =>
  huedBy(key, theme, fine)?.(fine[key])
