import { round2, round3 } from './outline.mjs'

export const PICTURES = 30

export function pictures(count) {
  const t = (picture) => round2((picture / count) * 100)
  return { t, at: (list) => list.map(([picture, ...rest]) => [t(picture), ...rest]), seconds: count / PICTURES }
}

export function arc(stage, hint, { at, land, from = [0, 0], to = [0, 0], high = 20, turn = 0, back, pivot }, ...kids) {
  const [fromX, fromY] = from
  const [toX, toY] = to
  const same = fromX === toX && fromY === toY
  if (!same && back === undefined)
    throw new Error(`${hint}: it lands elsewhere, so say when it goes back unseen (back)`)
  const peak = Math.min(fromY, toY) - high
  const up = Math.sqrt(fromY - peak)
  const down = Math.sqrt(toY - peak)
  const top = round2(at + ((land - at) * up) / (up + down))
  const home = (...start) =>
    same
      ? [[100, ...start]]
      : [
          [back, ...start],
          [100, ...start],
        ]
  const turned = turn % 360 === 0 ? [[100, turn]] : home(0)
  const kid = turn
    ? stage.group(`${hint}-turn`, { pivot, turn: [[0, 0], [at, 0, 'even'], [land, turn, 'hold'], ...turned] }, ...kids)
    : kids.join('')
  const flight = [
    [0, 0, fromY],
    [at, 0, fromY, 'rise'],
    [top, 0, peak, 'fall'],
    [land, 0, toY, 'hold'],
    ...home(0, fromY),
  ]
  const across = [[0, fromX, 0], [at, fromX, 0, 'even'], [land, toX, 0, 'hold'], ...home(fromX, 0)]
  return stage.group(`${hint}-side`, { move: across }, stage.group(`${hint}-fly`, { move: flight }, kid))
}

export function spring(from, far, beat, rest = 0) {
  const swings = [1, -0.56, 0.34, -0.2, 0.08].map((part, i) => [
    round2(from + beat * (i + 1)),
    round3(rest + far * part),
  ])
  return [[from, rest, 'snap'], ...swings, [round2(from + beat * 6), rest]]
}

export const press = (at, high, curve) => [at, round3(1 / high ** 0.7), high, ...(curve ? [curve] : [])]

export function follow(list, late, much = 1, base = 0) {
  const weaker = (value) => (typeof value === 'number' ? base + (value - base) * much : value)
  const middle = list.slice(1, -1).filter(([at]) => at + late < 99)
  const out = [
    [0, ...list[0].slice(1)],
    ...middle.map(([at, ...rest]) => [at + late, ...rest.map(weaker)]),
    [100, ...list.at(-1).slice(1)],
  ]
  return out.filter(([at], i) => !i || at > out[i - 1][0])
}
