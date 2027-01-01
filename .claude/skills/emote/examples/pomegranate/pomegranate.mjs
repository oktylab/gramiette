import { arc, drawing, icon, pictures, spring } from '<skill>/scripts/stage.mjs'

const LAST = 83
const FIRST_BLOW = 16
const SECOND_BLOW = 32
const LETS_GO = 40
const ENTERS = 50
const KNOCKS = 51
const GONE = 58
const BACK = 64

const PULL = 1.7
const FOOT = [61, 124]
const MIDDLE = [61.5, 74]
const ROUND = 50
const HAND = [163, 73]

const { at, t, seconds } = pictures(LAST)
const f = icon('pomegranate', {
  seconds,
  story:
    'A wooden spoon knocks on its back and the rubies jump out of their pits and rain over the edge, a second knock ' +
    'for the rest, the last one lets go late, and a new one rolls in and shoves the light empty shell out.',
})

const PITS = 27
const SHELL = f.range(0, PITS - 1)
const rubies = []
for (const { i, fill } of f.parts.slice(PITS)) {
  if (fill === '#ff9db0') rubies.at(-1).parts.push(i)
  else rubies.push({ parts: [i], y: f.parts[i].box.cy, pivot: [f.parts[i].box.cx, f.parts[i].box.cy] })
}

const each = (from, till, place) =>
  Array.from({ length: till - from + 1 }, (_, i) => [from + i, ...place(from + i), from + i === till ? 'hold' : 'even'])

const RAINS_FIRST = [
  [11, 0, -17, 13, -150],
  [2, 1, 18, 11, 130],
  [12, 0, 7, 14, 90],
  [3, 2, -11, 8, -110],
  [13, 0, -22, 12, -190],
  [16, 1, 12, 12, 160],
  [17, 0, -4, 9, 70],
  [1, 2, -8, 14, -80],
  [5, 1, -21, 5, -120],
]
const RAINS_SECOND = [
  [9, 0, -20, 11, -170],
  [10, 1, 12, 13, 100],
  [0, 2, 7, 13, -90],
  [6, 0, 19, 13, 150],
  [7, 1, 9, 6, 80],
  [14, 0, -2, 8, -60],
  [4, 2, -15, 5, -130],
  [15, 1, 4, 10, 50],
]
const HANGS = 8

const fallen = 142
const drop = ([which, late, side, high, turn], blow) => {
  const { parts, pivot } = rubies[which]
  const deep = fallen - pivot[1]
  const flight = Math.sqrt((2 * high) / PULL) + Math.sqrt((2 * (deep + high)) / PULL)
  const leaves = blow + late * 0.6
  const way = { at: t(leaves), land: t(leaves + flight), to: [side, deep], high, turn, back: t(BACK), pivot }
  return arc(f, 'ruby', way, f.part(parts))
}

const knock = (blow, far) => spring(blow, far, 2.6)
const rocks = [[0, 0], ...knock(FIRST_BLOW, -5), ...knock(SECOND_BLOW, -7.5), [LAST, 0]]
const until = (moment) => [...rocks.filter(([picture]) => picture <= moment), [LAST, 0]]
const riding = (moment, hint, ...kids) => f.group(hint, { pivot: FOOT, turn: at(until(moment)) }, ...kids)

const hanging = rubies[HANGS]
const NAIL = [hanging.pivot[0] + 3, hanging.pivot[1] - 7]
const dangles = [
  [0, 0],
  [SECOND_BLOW, 0, 'snap'],
  [SECOND_BLOW + 2, 34],
  [SECOND_BLOW + 4.5, -28],
  [SECOND_BLOW + 7, 14],
  [LETS_GO, 0, 'hold'],
  [LAST, 0],
]
const lastOne = f.group('dangle', { pivot: NAIL, turn: at(dangles) }, drop([HANGS, 0, -4, 0.2, -70], LETS_GO))

const shoved = (picture) => {
  const i = picture - KNOCKS
  return -14 * i - 0.8 * i * i
}
const leaves = {
  move: at([[0, 0, 0], ...each(KNOCKS, GONE, (picture) => [shoved(picture), 0]), [BACK, 0, 0], [LAST, 0, 0]]),
}
const rollsOff = {
  pivot: MIDDLE,
  turn: at([[0, 0], ...each(KNOCKS, GONE, (picture) => [(shoved(picture) / ROUND) * 57.3]), [BACK, 0], [LAST, 0]]),
}
const old = f.only(
  'old',
  0,
  t(GONE),
  f.group('off', leaves, f.group('over', rollsOff, f.group('rock', { pivot: FOOT, turn: at(rocks) }, SHELL))),
  riding(
    SECOND_BLOW,
    'ride',
    RAINS_SECOND.map((one) => drop(one, SECOND_BLOW)),
  ),
  f.group('rock', { pivot: FOOT, turn: at(rocks) }, lastOne),
  RAINS_FIRST.map((one) => drop(one, FIRST_BLOW)),
)

const comes = [118, 105, 91, 77, 63, 49, 36, 24, 14, 6, 0, -4, -6.4, -7].map((way, i) => [ENTERS + i, way])
const settles = [
  [67, 3.2],
  [71, -1.4],
  [75, 0],
  [LAST, 0],
]
const rolled = (write) =>
  at([
    [0, ...write(0), 'hold'],
    ...comes.map(([picture, way]) => [picture, ...write(way), way === -7 ? 'glide' : 'even']),
    ...settles.map(([picture, way]) => [picture, ...write(way)]),
  ])
const fresh = f.only(
  'new',
  t(ENTERS),
  100,
  f.group(
    'in',
    { move: rolled((way) => [way, 0]) },
    f.group('roll', { pivot: MIDDLE, turn: rolled((way) => [(way / ROUND) * 57.3]) }, f.range(0, f.parts.length - 1)),
  ),
)

const AWAY = 50
const swings = [
  [0, AWAY],
  [3, AWAY],
  [9.5, 6],
  [14, 10.5],
  [FIRST_BLOW, 0, 'snap'],
  [FIRST_BLOW + 4, 8],
  [SECOND_BLOW - 7, 5.5],
  [SECOND_BLOW - 2, 10.5],
  [SECOND_BLOW, 0, 'snap'],
  [SECOND_BLOW + 4, 8],
  [SECOND_BLOW + 10, AWAY],
  [LAST, AWAY],
].map(([picture, angle, curve], i, all) => {
  const hits = all[i + 1]?.[1] === 0
  return [picture, angle, curve ?? (hits ? 'fall' : 'glide')]
})
const spoon = f.group(
  'spoon',
  { pivot: HAND, turn: at(swings) },
  drawing('pomegranate-spoon').parts.map(({ d, fill }) => f.outline(d, { fill, hint: 'wood' })),
)

f.save(old, fresh, spoon)
