import { food } from '../tools/stage.mjs'
import { text } from '../tools/cubic.mjs'
const f = food('block', { seconds: 3.2, story: 'The slice curls up, throws itself back against the butter, stands there as if never cut, then leans out, falls flat with a slap and skids to the rim while the dish rocks.' })
const tenth = (x) => Math.round(x * 10) / 10
// an outline given anew for each moment: list of [at, flat points, curve]
const poses = (list, opts) => { const base = list[0][1]; return f.outline(text([{ v: base, closed: true }]), { ...opts, shape: list.map(([at, v, c]) => { let i = 0; return [at, () => { const q = [tenth(v[i]), tenth(v[i + 1])]; i = (i + 2) % v.length; return q }, ...(c ? [c] : [])] }) }) }
// the slice is a slab: s runs from its foot to its top skin, v along the cut, t from the cut face to the face that was outside
const mix = (a, b, x) => [a[0] + (b[0] - a[0]) * x, a[1] + (b[1] - a[1]) * x], rad = Math.PI / 180
const foot = (v, m) => mix(mix([48.6, 67.3], [78.9, 81.5], v), mix([37.6, 67.4], [63.4, 81.4], v), m), up = (v) => [.2 - .2 * v, -32.7 - 1.6 * v], out = (v) => [-27 - 3.2 * v, 7.1 + 3 * v]
const model = (s, v, t, { a, k = 0, m, y = 0, l = 0 }) => { a *= rad; k = (k || .001) * rad; const c = (Math.sin(a + k * s) - Math.sin(a)) / k, e = (Math.cos(a) - Math.cos(a + k * s)) / k, U = up(v), O = out(v), b = foot(v, m), q = a + k * s, C = Math.cos(q) * t, S = Math.sin(q) * t
  return [b[0] + c * U[0] + e * O[0] - C * 8 + l * s * s, b[1] + c * U[1] + e * O[1] + C * 3.3 + S * 8 - y - l * s * s * .36] }
const lies = { a: 90, k: 0, m: 1 }, corner = { '000': [37.4, 67.7], '010': [63.6, 81.6], '100': [10.6, 74.5], '110': [33.6, 91.6], '001': [37, 75.4], '011': [63, 88.2], '101': [10.4, 81.4], '111': [33.8, 99.6] }
const still = Object.fromEntries(Object.entries(corner).map(([n, p]) => { const g = model(+n[0], +n[1], +n[2], lies); return [n, [p[0] - g[0], p[1] - g[1]]] }))
const spot = (s, v, t, pose) => { const h = model(s, v, t, pose), w = Math.max(0, Math.min(1, pose.w ?? pose.m)); for (const n in still) { const q = (n[0] === '1' ? s : 1 - s) * (n[1] === '1' ? v : 1 - v) * (n[2] === '1' ? t : 1 - t) * w; h[0] += still[n][0] * q; h[1] += still[n][1] * q } return h }
// a face: four corners in (s, v, t), each with how far it is rounded; its edges bend with the slab
const face = (corners, pose) => { const P = (a, b, x) => spot(...a.slice(0, 3).map((q, i) => q + (b[i] - q) * x), pose), n = corners.length, v = []; for (let i = 0; i < n; i++) { const a = corners[i], b = corners[(i + 1) % n], z = corners[(i + n - 1) % n], ra = a[3], rb = b[3]
    if (!i) v.push(...P(a, z, ra)); v.push(...P(a, z, ra * .4), ...P(a, b, ra * .4), ...P(a, b, ra)); v.push(...P(a, b, ra + (1 - ra - rb) / 3), ...P(a, b, 1 - rb - (1 - ra - rb) / 3), ...P(a, b, 1 - rb)) } return v }
const inner = [[0, 0, 0, .16], [0, 1, 0, .03], [1, 1, 0, .02], [1, 0, 0, .02]], outer = [[0, 0, 1, .06], [0, 1, 1, .02], [1.03, 1, 1, .02], [1.03, 0, 1, .02]], skin = [[1, 0, -.07, .03], [1, 1, -.07, .02], [1, 1, 1, .02], [1, 0, 1, .06]], side = [[0, 1, -.07, .03], [1, 1, -.07, .02], [1, 1, 1, .02], [0, 1, 1, .1]]
const T = [
  [0, lies], [7, lies], [12, { a: 90, k: -8, m: 1.02 }], [16, { a: 88, k: -60, m: .96 }, 'rise'], [20.5, { a: 46, k: -34, m: .6, y: 9, w: .3 }], [24, { a: 8, k: 16, m: .1, y: 3, w: 0 }, 'fall'], [26, { a: 0, m: 0 }, 'rise'], [29, { a: 0, m: 0, l: 6 }], [33.5, { a: 0, m: 0, l: -3.5 }], [41, { a: 0, m: 0 }],
  [44, { a: 4, k: 12, m: .06, w: 0 }], [47, { a: 14, k: 22, m: .16, w: 0 }, 'fall'], [51, { a: 48, k: 18, m: .5, y: 2, w: .3 }, 'even'], [54, { a: 90, k: -4, m: 1 }, 'rise'], [57, { a: 90, k: -34, m: 1.2 }], [60.5, { a: 90, k: 3, m: 1.42 }, 'rise'], [64, { a: 90, k: -12, m: 1.5 }], [68, { a: 90, k: 1, m: 1.45 }], [80, { a: 90, k: 0, m: .94 }], [87, lies], [100, lies]]
const slab = (corners, fill, hint, a = 0, b = 100) => poses(T.filter(([at], i) => !i || i === T.length - 1 || (at >= a && at <= b && !(hint === 'inner' && at > 25 && at < 44))).map(([at, p, c]) => [at, face(corners, p), c]), { fill, hint })
const seen = (hint, list, ...kids) => f.group(hint, { fade: list.map(([a, o]) => [a, o, 'hold']) }, ...kids)
const slice = seen('moving', [[0, 0], [7, 1], [87, 0], [100, 0]], seen('outer', [[0, 0], [16.4, 1], [51.6, 0], [100, 0]], slab(outer, '#ffebc9', 'outer', 16, 54)), seen('inner', [[0, 1], [21, 0], [48, 1], [100, 1]], slab(inner, '#ffebc9', 'inner')), slab(skin, '#ffe265', 'skin'), slab(side, '#feb502', 'side')) + seen('lying', [[0, 1], [7, 0], [87, 1], [100, 1]], f.part([9, 10, 11]))
// the butter: whatever strikes it makes its top sway
const sway = (x, y) => Math.max(0, Math.min(1.1, (84 - y - (x < 78 ? (78 - x) * .5 : (x - 78) * .42)) / 36)), lean = (l, d = 0) => (x, y) => { const h = sway(x, y); return [tenth(x + l * h * h), tenth(y - l * h * h * .36 + d * h)] }
const L = [[0, lean(0)], [26, lean(0), 'rise'], [29, lean(6)], [33.5, lean(-3.5)], [41, lean(0)], [47, lean(1.6, -1)], [54.5, lean(0, 3), 'rise'], [58, lean(1.6, -2.4)], [62, lean(-1, 1)], [68, lean(0)], [100, lean(0)]]
const butter = f.part([6, 7, 8], { shape: L })
// while the slice stands against the block nothing marks the join: both rounded edges are bridged
const still0 = (p) => p.flatMap((q, i) => { const n = p[(i + 1) % p.length], a = [0, 1].map((k) => q[k] + (n[k] - q[k]) / 3), b = [0, 1].map((k) => q[k] + (n[k] - q[k]) * 2 / 3); return [...(i ? [] : q), ...a, ...b, ...n] })
const bridge = (pts, fill) => { const at = [26, 29, 33.5, 41], P = at.map((m) => { const t = T.find((k) => k[0] === m), l = L.find((k) => k[0] === m); return [m, still0(pts(t[1], l[1])), ...(m === 26 ? ['rise'] : m === 41 ? ['hold'] : [])] }); return poses([[0, P[0][1], 'hold'], ...P, [100, P[0][1]]], { fill, hint: 'bridge' }) }
const join = seen('join', [[0, 0], [26, 1], [41.5, 0], [100, 0]], bridge((t, l) => [spot(1, 0, .9, t), spot(1, 0, .1, t), l(63.5, 29.6), spot(1, .3, .1, t)], '#ffe265'), bridge((t, l) => [spot(0, 1, .7, t), l(89.5, 76.6), spot(.2, 1, .1, t)], '#feb502'))
const shade = f.group('shade', { pivot: [72, 84], size: [[0, 1, 1], [16, 1, 1, 'rise'], [21, .7, .9], [25, .3, .8], [48, .3, .8, 'fall'], [54, 1, 1], [100, 1, 1]], fade: [[0, 1], [10, 1], [16, 0], [51, 0], [54, 1], [100, 1]], move: [[0, 0, 0], [54, 0, 0, 'rise'], [64, -6, 1], [80, 1, 0], [87, 0, 0], [100, 0, 0]] }, f.part(3))
const rock = [[0, 0], [16, 0], [21, -1.2], [25.5, 1, 'rise'], [28.5, 3.4], [33, -1.8], [38, .7], [43, 0], [53, 0, 'rise'], [56.5, -5.2], [61.5, 3], [66.5, -1.8], [72, 1], [78, -.4], [84, 0], [100, 0]]
const hop = [[0, 0, 0], [53.5, 0, 0, 'rise'], [57, 0, -5, 'fall'], [60.5, 0, 0, 'rise'], [62.5, 0, -1.2, 'fall'], [64.5, 0, 0], [100, 0, 0]]
f.save(f.group('dish', { pivot: [58, 104], turn: rock, move: [[0, 0, 0], [53.5, 0, 0, 'rise'], [55.5, 0, 1.5], [59, 0, 0], [100, 0, 0]] }, f.part([0, 1, 2]), shade, f.part([4, 5]), f.group('butter', { move: hop }, butter), slice, join))
