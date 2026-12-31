import { food, curves } from '../tools/stage.mjs'
import { text } from '../tools/cubic.mjs'
const N = 66 // pictures in the loop, at 30 a second; every moment below is a picture
const f = food('chocolate', { seconds: N / 30, story: 'The first groove cracks open from its upper edge until the row snaps off and tumbles away, then a jerk of the wrapper shakes the broken rest out of the foil and a fresh bar shoots after it, hits its corner and knocks it out of the picture.' })
Object.assign(curves, { strain: 'cubic-bezier(0.45, 0.05, 0.85, 0.6)', drop: 'cubic-bezier(0.333, 0, 0.667, 0.333)', shot: 'cubic-bezier(0.4, 0.05, 0.75, 0.6)', brake: 'cubic-bezier(0.15, 0.6, 0.5, 1)' })
const DARK = '#50352f', TOP = '#865c50', cu = (k) => (typeof k.at(-1) === 'string' ? [k.at(-1)] : []), tenth = (x) => Math.round(x * 10) / 10
const T0 = (k) => +((k[0] / N) * 100).toFixed(2), time = (list) => list.map((k) => [T0(k), ...k.slice(1)])
// The bar lies aslant. u runs along it into the wrapper, v across it from its lower (0) to its upper edge (1), t down its side; V0 is the lower end of the first groove.
const D = [.697, .717], V0 = [23.87, 60.7], C = [39.03, -41.25], T = [-4.3, 4.6]
const at = (u, v, t = 0) => [V0[0] + C[0] * v + D[0] * u + T[0] * t, V0[1] + C[1] * v + D[1] * u + T[1] * t]
const det = D[0] * C[1] - C[0] * D[1], uOf = (x, y) => ((x - V0[0]) * C[1] - C[0] * (y - V0[1])) / det
const flat = (p) => { const c = [...p, p[0]]; return [p[0], ...c.slice(1).flatMap((q, i) => [c[i], q, q])] }
const plain = (pts) => text([{ v: flat(pts).flat(), closed: true }], 10)
// an outline with soft corners: a point may carry how far its corner is cut back
const soft = (pts) => { const n = pts.length, go = (a, b, r) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [a[0] + ((b[0] - a[0]) * r) / l, a[1] + ((b[1] - a[1]) * r) / l] }; let s = ''; pts.forEach(([q, r = 0], i) => { const a = go(q, pts[(i + n - 1) % n][0], r), b = go(q, pts[(i + 1) % n][0], r), w = (p) => p.map((x) => x.toFixed(2)).join(' '); s += `${i ? 'L' : 'M'}${w(a)}`; if (r) s += `C${w(go(q, a, r * .4))} ${w(go(q, b, r * .4))} ${w(b)}` }); return s + 'Z' }
const dark = (d) => f.outline(d, { fill: DARK, hint: 'dark' }), light = (d) => f.outline(d, { fill: TOP, hint: 'light' }), seen = (d) => f.outline(d, { fill: '#ffffff', hint: 'seen' })
// an outline that passes through several drawings of itself: [picture, points, curve]
const poses = (list, opts) => { const now = list.map(([m, p, ...c]) => [m, flat(p).flat().map(tenth), ...c]); return f.outline(text([{ v: now[0][1], closed: true }], 10), { ...opts, shape: time(now).map(([m, v, ...c]) => { let i = 0; return [m, () => { const r = [v[i], v[i + 1]]; i = (i + 2) % v.length; return r }, ...c] }) }) }
const only = (hint, a, b, ...kids) => f.group(hint, { fade: time([[0, 0, 'hold'], [a, 1, 'hold'], [b, 0, 'hold'], [N, 0]]) }, ...kids)
const go = (list, turn) => time(list.map((k) => (turn ? k : k.length - cu(k).length === 2 ? [k[0], D[0] * k[1], D[1] * k[1], ...cu(k)] : k)))

const WIND = 3, SNAP = 12, OUT = 23, PULL = 27, STOP = 31, HIT = 35, GONE = 39.5, BACK = 60

// ---- the one line both halves break along: where across the bar, how far from the middle of the groove, how broad the broken face of the rest is there.
// clean along the lower square, a big piece out of the rest in the middle, a small tooth of the rest near the upper end
const JAG = [[0, .2, 1.9], [.16, .7, 1.5], [.31, .1, 2.1], [.45, .5, 1.6], [.49, 1, 2.2], [.545, 5.2, 2.9], [.63, 6.4, 2.4], [.7, 4.3, 2.9], [.745, .6, 2.6], [.8, -.4, 2.2], [.845, -2.7, 3], [.885, -.5, 1.8], [.94, .5, 1.6], [.995, -.2, 2.1]]
const line = JAG.map(([v, u]) => at(u, v)), low = at(JAG[0][1], -.4), high = at(-.2, 1.4)

// ---- the bar with Google's edges and grooves, carried on under the wrapper as far as `end`; one row more has its groove at 29
const upto = (a, b, u) => { const p = uOf(...a), x = (u - p) / (uOf(...b) - p); return [a[0] + (b[0] - a[0]) * x, a[1] + (b[1] - a[1]) * x] }
const E = { top: [[9.51, 46.6], [40.82, 77.26]], far: [[63.6, 20.59], [79.9, 37.54]], foot: [[20.36, 66.11], [37.69, 81.88]], g1: [[17.71, 46], [46.65, 73.75]], g2: [[20.34, 45.06], [48.38, 71.94]], g3: [[46.99, 17.09], [73.72, 44.24]], g4: [[47.86, 14.42], [75.5, 42.49]], m1: [[33.03, 31.1], [58.7, 56.66]], m2: [[34.8, 29.35], [60.45, 54.9]] }
const strip = (a, b, from, to) => dark(plain([upto(...a, from), upto(...a, to), upto(...b, to), upto(...b, from)]))
const lines = (from, end) => [strip(E.g1, E.g2, from, end), strip(E.g3, E.g4, from, end), strip(E.m1, E.m2, from, end)]
const END = 50, more = (p, u, v) => [p[0] + D[0] * u + C[0] * v, p[1] + D[1] * u + C[1] * v]
const fresh = [dark(plain([upto(...E.foot, 6), upto(...E.foot, END), more(upto(...E.top, END), 0, .06), more(upto(...E.top, 6), 0, .06)])), f.part(0), light(plain([upto(...E.top, 12), upto(...E.top, END), upto(...E.far, END), upto(...E.far, 19), more(upto(...E.far, 10), 0, -.05)])), f.part([1, 2, 3, 4, 5]), ...lines(14, END)]

// ---- the broken rest: one row and what stood under the wrapper, with an end of its own: soft corners and a dark end face
const REAR = 26.5, FACE = 3
const strips = (open) => [...line.map((p, i) => p), ...JAG.map(([v, u, w], i) => at(u + w * open(v), v)).reverse()]
const cut = (tip) => (v) => Math.max(0, Math.min(1, (v - tip) / .22))
const scar = poses([[WIND, strips(cut(1.05))], [7, strips(cut(.7)), 'even'], [9.5, strips(cut(.35)), 'even'], [SNAP, strips(cut(-.25)), 'hold'], [BACK, strips(cut(1.05))]], { fill: DARK, hint: 'scar' })
const rest = [dark(soft([[at(-4, 0, 1)], [at(REAR + FACE, 0, .85), 3], [at(REAR + FACE, .912), 3.4], [at(REAR - 1.4, .982)], [at(REAR - 6, .9)], [at(-4, .1)]])), light(soft([[at(-6, -.002)], [at(REAR, .012), 2.6], [at(REAR, .993), 3], [at(-6, .995)]])), ...lines(-3, REAR + .5), f.part([4, 5]), scar]
const stub = f.window('rest', seen(plain([low, ...line, high, at(70, 1.4), at(70, -.8)])), rest)

// ---- as far as the crack has not come yet the bar is still one piece: it is seen between the two halves
const tip = (v) => [at(-9, -.5), at(-9, v - .03), at(0, v), at(3, v + .02), at(9, v - .04), at(9, -.5)]
const joint = only('joint', WIND, SNAP, f.window('joint', poses([[WIND, tip(1.2)], [5, tip(.97), 'even'], [7, tip(.72), 'even'], [9.5, tip(.4), 'even'], [SNAP, tip(-.3), 'hold'], [BACK, tip(1.2)]], { fill: '#ffffff', hint: 'tip' }), [f.part([0, 1, 2, 3, 4])]))

// ---- the row: Google's own drawing as far as the break. Stiff, it turns round the lower end of the groove, then it flies; as it tips over, its broken face comes into sight
const side = (k) => { const o = k ? 0 : -.8; return [at(-1.5, 0), at(-1.5, 0, 1), at(.3 + o + k, 0, 1), ...JAG.slice(1).map(([v, u]) => at(u + o + k * (1 - .2 * v), v - .02 * k)), ...JAG.map(([v, u]) => at(u - .8, v)).reverse()] }
const row = [poses([[SNAP, side(0)], [17, side(4.4), 'hold'], [BACK, side(0)]].map((k, i) => (i ? k : [...k, 'even'])), { fill: DARK, hint: 'row-face' }), f.window('row', seen(plain([low, ...line, high, at(-60, 1.4), at(-60, -.8)])), f.part([0, 1, 2, 3, 4]))]
const loose = only('row', WIND, OUT + .5,
  f.group('row-side', { move: time([[0, 0, 0], [SNAP, 0, 0, 'even'], [OUT + .5, -24, 0, 'hold'], [BACK, 0, 0], [N, 0, 0]]) },
    f.group('row-fall', { move: time([[0, 0, 0], [SNAP, 0, 0, 'rise'], [13.6, 0, -.3, 'drop'], [OUT + .5, 0, 132, 'hold'], [BACK, 0, 0], [N, 0, 0]]) },
      f.group('row-turn', { pivot: [31, 34], turn: time([[0, 0], [SNAP, 0, 'even'], [OUT + .5, -82, 'hold'], [BACK, 0], [N, 0]]) },
        f.group('strain', { pivot: V0, turn: time([[WIND, 0], [6, -.9], [7, -.5], [8.2, -1.6], [9.2, -1.2], [10.5, -2.5], [SNAP, -3.4, 'hold'], [BACK, 0]]) }, row)))))

// ---- how the bars slide in the hand: picture, how far along the bar
const FAR = 58, SLID = -21.5, BLOW = REAR + FACE + SLID + 23.2
const bar = f.group('fresh', { move: go([[0, 0], [WIND, 0, 'hold'], [WIND + .1, FAR, 'hold'], [30.5, FAR, 'shot'], [HIT, BLOW, 'even'], [36, BLOW - 7, 'brake'], [41, -1.5, 'glide'], [45, .7], [49, 0], [N, 0]]) }, fresh)
const old = only('old', WIND, GONE, f.group('slip', { move: go([[0, 0], [SNAP, 0], [15, 1.6], [PULL, 0], [28.5, 0, 'shot'], [32, -10.5, 'even'], [HIT, SLID, 'even'], [GONE, SLID * D[0] - 48, SLID * D[1] - 82, 'hold'], [BACK, 0], [N, 0]]) },
  f.group('tip', { pivot: at(REAR + 1, .02), turn: go([[0, 0], [31, 0, 'shot'], [HIT, -5, 'even'], [GONE, 48, 'hold'], [BACK, 0], [N, 0]], true) }, stub)))

// ---- the foil hangs on the bar: its torn edge is dragged along and crackles, its lower edge stays
const lip = (a, w = 0, b = 0) => (x, y) => { const s = x * D[0] + y * D[1], v = (x - 65) * .69 - (y - 62.6) * .72, k = Math.max(0, Math.min(1, (98 - s) / 17)), z = k * (a + w * Math.sin(v / 5.5)), o = b * Math.max(0, Math.min(1, (-14 - v) / 16)) * Math.max(0, Math.min(1, (94 - s) / 8)); return [tenth(x + D[0] * z + .3 * w * k * Math.cos(v / 4) - .69 * o), tenth(y + D[1] * z + .72 * o)] }
const foil = f.range(10, 14, { shape: time([[SNAP, lip(0), 'rise'], [15, lip(-2, -2)], [PULL, lip(2.4, 1.3)], [32, lip(-3, 1.5, 3)], [37, lip(-4.6, -2.4, 4), 'rise'], [43, lip(2, 2.2)], [49, lip(-1, -1.4)], [56, lip(0)]]) })

// ---- the hand that holds the wrapper: thrown back when the row snaps, drawn back once more, jerked forward and stopped, so that what is loose in it goes on
const hand = f.group('hand', { pivot: [86, 86],
  move: time([[0, 0, 0], [SNAP, 0, 0, 'rise'], [15, 2.8, 2.8], [20, -.4, -.4], [PULL, 2.2, 2.6, 'shot'], [STOP, -4.5, -4.6, 'glide'], [36, 0, 0], [41, -1.5, -1.6], [46, .5, .5], [51, 0, 0], [N, 0, 0]]),
  turn: time([[0, 0], [SNAP, 0, 'rise'], [15, 3.6], [20, -.6], [PULL, 1.4], [STOP, -1.5], [36, .4], [41, -.8], [46, .3], [51, 0], [N, 0]]) },
  f.window('wrapped', seen(plain([[-90, -90], [150, -90], [121, 78], [80.5, 118], [46, 85.5], [40, 88], [-90, 88]])), [bar, joint, old]), f.range(6, 9), foil)

// ---- two splinters: a big one that goes after the row, a small one that falls in front of the wrapper
const chip = (hint, u, v, end, [x, y], high, turn, under, face) => { const c = at(u, v), put = (p) => p.map(([a, b, r]) => [[c[0] + a, c[1] + b], r]), up = Math.sqrt(high), down = Math.sqrt(y - c[1] + high), top = SNAP + ((end - SNAP) * up) / (up + down)
  return only(hint, SNAP, end, f.group(hint + '-side', { move: time([[0, 0, 0], [SNAP, 0, 0, 'even'], [end, x - c[0], 0, 'hold'], [N, 0, 0]]) }, f.group(hint + '-fall', { move: time([[0, 0, 0], [SNAP, 0, 0, 'rise'], [top, 0, -high, 'drop'], [end, 0, y - c[1], 'hold'], [N, 0, 0]]) }, f.group(hint + '-turn', { pivot: c, turn: time([[0, 0], [SNAP, 0, 'even'], [end, turn, 'hold'], [N, 0]]) }, dark(soft(put(under))), light(soft(put(face))))))) }
const splinter = chip('splinter', 3, .66, 26, [8, 142], 24, -230, [[-6.4, -1.2, .8], [-1.5, -3.6, .9], [5.8, -1.9, .7], [6.6, .9, .8], [1.4, 4, 1], [-5.2, 2.2, .8]], [[-6.4, -1.2, .8], [-1.5, -3.6, .9], [5.8, -1.9, .7], [.8, 1.3, .8]])
const bit = chip('bit', -.5, .95, 23, [104, 134], 8, 200, [[-3.4, -2.2, .7], [1.5, -3.4, .7], [3.9, .3, .7], [2.1, 3.2, .8], [-2.4, 2.5, .7]], [[-3.4, -2.2, .7], [1.5, -3.4, .7], [3.9, .3, .7], [-.8, .9, .6]])
f.save(splinter, hand, loose, bit)
