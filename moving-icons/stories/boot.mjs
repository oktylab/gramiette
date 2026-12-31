import { readFileSync, writeFileSync } from 'node:fs'; import { food, curves } from '../tools/stage.mjs'; import { cubic, text, bend } from '../tools/cubic.mjs'
const f = food('boot', { seconds: 2.1, story: 'It takes one heavy step: the shaft leans over, the heel peels off the ground while the sole bends at the ball of the foot, the toe pushes off, the foot swings up, back and forward in one low arc, strikes with the heel and slaps down, the shaft sinks into its folds and springs up again, and the loose tongue nods and flips back last.' })
const { sin, cos, PI, min, max, abs } = Math, rad = (d) => d * PI / 180, step = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const about = ([cx, cy], d) => (x, y) => { const a = rad(d); return [cx + (x - cx) * cos(a) - (y - cy) * sin(a), cy + (x - cx) * sin(a) + (y - cy) * cos(a)] }
// where it bends: the ball of the foot (the crease runs across the foot, up and to the right) and the ankle
const BALL = [76, 100], ANKLE = [40, 74], HEEL = [14, 95], across = [.84, .545]
// flex: the heel's side stays, the toe turns up by so many degrees. lean: the shaft tips forward. sag: it sinks into its two folds, and the padded roll between them is pressed out at the back. tongue: its flap nods forward
// the bend itself: a line through the foot keeps its length and turns little by little between ZONE before the ball and ZONE behind it, and what lies above and below goes along square to it. So heel and toe stay as they are and nothing has a corner. The whole is as if the toe had turned about the ball
const ZONE = 28, bends = new Map(), bent = (deg) => { if (bends.has(deg)) return bends.get(deg); const N = 80, a = (i) => -rad(deg) * step(0, N, i), l = [[0, 0]]; for (let i = 0; i < N; i++) { const m = (a(i) + a(i + 1)) / 2; l.push([l[i][0] + cos(m) * 2 * ZONE / N, l[i][1] + sin(m) * 2 * ZONE / N]) }
  const [ex, ey] = l[N], w = rad(deg), k = w ? ZONE / (ex + ey / Math.tan(w)) : 1, q = (s) => { const i = min(N, max(0, (s + ZONE) / 2 / ZONE * N)), j = min(N - 1, Math.floor(i)), u = i - j, over = s - min(ZONE, max(-ZONE, s)), c = a(i); return [-ZONE + k * (l[j][0] + (l[j + 1][0] - l[j][0]) * u) + over * cos(c), k * (l[j][1] + (l[j + 1][1] - l[j][1]) * u) + over * sin(c), c] }
  bends.set(deg, q); return q }
const flexed = (x, y, deg) => { const L = Math.hypot(...across), [ux, uy] = across.map((v) => v / L), dx = x - BALL[0], dy = y - BALL[1], h = dy * ux - dx * uy, [s, d, c] = bent(deg)(dx * ux + dy * uy), S = s - sin(c) * h, D = d + cos(c) * h; return [BALL[0] + S * ux - D * uy, BALL[1] + S * uy + D * ux] }
// where heel and arch meet, the edge between leather and sole is a little flatter while it bends, so that it runs in one curve
const ARCH = [37.2, 96.2], FLAT = 1.3
const hump = (a, b, c, x) => step(a, b, x) * step(c, b, x)
const pose = ({ flex = 0, lean = 0, sag = 0, tongue = 0 }) => (x, y) => { const x0 = x, y0 = y
  if (tongue) [x, y] = about([54, 46], tongue * step(36, 54, x0) * step(47, 24, y0))(x, y)
  if (sag) { y += sag * (.62 * step(66, 43, y0) + .08 * step(44, 35, y0) + .3 * step(35, 24, y0)) * step(80, 58, x0); x += (x0 - 32) * .016 * sag * step(58, 44, y0) * step(16, 34, y0) - .28 * sag * step(31, 37, y0) * step(48.5, 42, y0) * step(24, 7, x0) }
  if (lean) [x, y] = about(ANKLE, lean * step(82, 34, y0 - max(0, x0 - 40) * .25) * step(92, 72, x0))(x, y)
  if (flex) { const u = (x0 - ARCH[0]) * .91 + (y0 - ARCH[1]) * .41, h = abs((y0 - ARCH[1]) * .91 - (x0 - ARCH[0]) * .41), w = FLAT * min(1, flex / 27) * step(24, 0, abs(u)) * step(6, 1.5, h);[x, y] = flexed(x, y, flex); x -= .41 * w; y += .91 * w }
  return [x, y] }
// a movement through its moments without a corner in it: [moment, value, speed there (per cent of the loop), another speed from there on]. Without a speed it takes the one of its neighbours, and stands at a turning point.
const track = (list) => list.map(([t, v, i, o], k) => { const a = list[k - 1], b = list[k + 1]; if (i === undefined) { const p = a && (v - a[1]) / (t - a[0]), q = b && (b[1] - v) / (b[0] - t); i = a && b && p * q > 0 ? 2 * p * q / (p + q) : 0 } return { t, v, i, o: o ?? i } })
const ease = (a, b) => { const d = b.v - a.v, l = b.t - a.t; if (!d) return 'even'; const c = [a.o * l / d / 3, 1 - b.i * l / d / 3].map((x) => +x.toFixed(2)), id = 'e' + c.join('_'); curves[id] = `cubic-bezier(.33, ${c[0]}, .67, ${c[1]})`; return id }
const speed = (l, t) => { const k = l.findIndex((q, i) => i && q.t >= t), a = l[k - 1], b = l[k], h = b.t - a.t, u = (t - a.t) / h; return a.v + u * h * a.o + u * u * (3 * (b.v - a.v) - h * (2 * a.o + b.i)) + u * u * u * (h * (a.o + b.i) - 2 * (b.v - a.v)) } // the value at a moment
// the peel gathers speed all the way to the moment the toe leaves, OFF. The toe stays where it stands until then
const OFF = 36, TOP = 27, peel = (t) => TOP * ((t - 18) / (OFF - 18)) ** 2.1, pace = (t) => 2.1 * peel(t) / (t - 18), P = (t) => [t, peel(t), pace(t)]
// moment, how it is bent. slack: how far the laces stand off the leather. The tongue is loose: it nods after the slap and flips back after the shaft
const K0 = [
  [0, {}], [9, {}],
  [18, { lean: 8, sag: 2.5, tongue: 3 }],
  [29, { flex: peel(29), lean: 5, sag: 3, slack: .6 }],
  [OFF, { flex: TOP, lean: -6, sag: 5.5, tongue: -5, slack: 1.6 }],
  [39.5, { flex: 24, lean: -10, sag: 9, tongue: 2, slack: 2.4 }],
  [43, { flex: 13, lean: -3, sag: 8, tongue: 8, slack: 1.6 }],
  [47.5, { lean: 10, sag: 5, tongue: 7, slack: .4 }],
  [55, { lean: 10, sag: -1, tongue: -9, slack: 1.2 }],
  [63.5, { lean: 6, sag: 8.6, tongue: 3, slack: -1 }],
  [68, { lean: 1.5, sag: 3.5, tongue: 20, slack: 1.6 }],
  [74, { lean: -3.5, sag: -3.8, tongue: -2, slack: 3.4 }],
  [81, { lean: .6, sag: .8, tongue: -15, slack: -.8 }],
  [92, {}], [100, {}] ]
const FLEX = track([[18, 0], P(29), [OFF, TOP, pace(OFF), 0], [39.5, 24], [43, 13], [47.5, 0]]), FLAP = track([[47.5, 7], [55, -9]]), SAG = track([[55, -1], [63.5, 8.6], [68, 3.5], [74, -3.8], [81, .8], [92, 0]])
const LEAD = (t) => (t >= 55 ? SAG : t >= 47.5 ? FLAP : FLEX), K = K0.map(([t, q], i) => { const n = K0[i + 1]; if (!n || t < 18 || t >= 92) return [t, q]; const l = LEAD(t), a = l.findIndex((k) => k.t === t); return [t, q, ease(l[a], l[a + 1])] })
const U = 5, big = (d) => bend(typeof d === 'string' ? cubic(d) : d, (x, y) => [x * U, y * U]) // drawn five times as large and set small again: whole numbers make a lighter file
// a long piece that lies where the foot bends is cut in two, which changes nothing at rest
const finer = (d) => d.map((p) => { const v = p.v.slice(0, 2); for (let i = 2; i < p.v.length; i += 6) { const q = [[v.at(-2), v.at(-1)], ...[0, 2, 4].map((k) => [p.v[i + k], p.v[i + k + 1]])], m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], a = m(q[0], q[1]), b = m(q[1], q[2]), c = m(q[2], q[3]), e = m(a, b), g = m(b, c), h = m(e, g), s = (h[0] - BALL[0]) * across[0] + (h[1] - BALL[1]) * across[1]
  if (Math.hypot(q[3][0] - q[0][0], q[3][1] - q[0][1]) > 20 && s > -30 && s < 12) v.push(...a, ...e, ...h, ...g, ...c, ...q[3]); else v.push(...p.v.slice(i, i + 6)) } return { ...p, v } })
// an outline bends at its corner points, the handles turn with the leather there, so that what is round stays round
const table = (d, g) => { const m = new Map(), put = (x, y, q) => m.set(`${x * U},${y * U}`, q.map((v) => v * U)), hand = (ax, ay, x, y) => { const h = .01, o = g(ax, ay), i = g(ax + h, ay), j = g(ax, ay + h), dx = x - ax, dy = y - ay; put(x, y, [o[0] + ((i[0] - o[0]) * dx + (j[0] - o[0]) * dy) / h, o[1] + ((i[1] - o[1]) * dx + (j[1] - o[1]) * dy) / h]) }
  for (const { v } of d) { for (let i = 2; i < v.length; i += 6) { hand(v[i - 2], v[i - 1], v[i], v[i + 1]); hand(v[i + 4], v[i + 5], v[i + 2], v[i + 3]) } for (let i = 0; i < v.length; i += 6) put(v[i], v[i + 1], g(v[i], v[i + 1])) } return (x, y) => m.get(`${x},${y}`) }
const tuned = (d, g) => (g.after ?? ((t) => t))(table(d, g), d)
const keep = (d, only, g = pose) => { const v = K.map(([t, p, c]) => { const q = Object.fromEntries(only.filter((k) => p[k]).map((k) => [k, p[k]])); return { k: [t, Object.keys(q).length ? tuned(d, g(q)) : null, ...(c ? [c] : [])], s: JSON.stringify(q) } }); return v.filter((k, i) => !i || i === v.length - 1 || k.s !== v[i - 1].s || k.s !== v[i + 1].s).map((k) => k.k) }
// in the bent states the handle before the arch turns into line with the one behind it, so that the sole has no corner there
const arched = (q) => Object.assign(pose(q), { after: (t, d) => { const v = d[0].v, k = v.findIndex((x, i) => i > 6 && i % 6 === 0 && Math.hypot(x - ARCH[0], v[i + 1] - ARCH[1]) < .3), at = (k) => t(v[k] * U, v[k + 1] * U), u = min(1, (q.flex ?? 0) / 10), A = at(k), B = at(k - 2), C = at(k + 2), b = Math.atan2(C[1] - A[1], C[0] - A[0]), a = Math.atan2(A[1] - B[1], A[0] - B[0]), m = (a + b) / 2, is = (x, y, k) => x === v[k] * U && y === v[k + 1] * U
  const hand = (P, side, w) => { const l = Math.hypot(P[0] - A[0], P[1] - A[1]) * (1 + .4 * u), c = w + (m - w) * u; return [A[0] + side * l * cos(c), A[1] + side * l * sin(c)] }
  return (x, y) => (is(x, y, k - 2) ? hand(B, -1, a) : is(x, y, k + 2) ? hand(C, 1, b) : t(x, y)) } })
// the heel's half of the sole never changes, so only the front half is written for every moment; the two overlap
const sole = () => { const v = f.parts[5].d[0].v, at = (a, b) => v.slice(a * 6 + 2, b * 6 + 2), fill = f.parts[5].fill
  const back = [{ v: [...v.slice(48, 50), ...at(8, 31)], closed: true }], front = [{ v: [...v.slice(30 * 6, 30 * 6 + 2), ...at(30, 55), ...at(0, 8)], closed: true }]
  return [f.outline(big(back), { fill, hint: 'heel-sole' }), f.outline(big(finer(front)), { fill, hint: 'sole', shape: keep(finer(front), ['flex'], arched) })] }
const UPPER = ['flex', 'lean', 'sag', 'tongue'], SHAFT = ['lean', 'sag', 'tongue'], part = (i, only, g) => { const all = [i].flat(), d = all.flatMap((k) => f.parts[k].d), e = only.includes('flex') ? finer(d) : d; return f.outline(big(e), { fill: f.parts[all[0]].fill, hint: `part-${all[0]}`, shape: keep(e, only, g) }) }
// the upper leather, its outline cut in two where the fold meets it
const upper = () => { const d = finer(f.parts[1].d), i = 12, all = (q) => { const t = table(d, pose(q)); return d.map(({ v }, n) => { const o = []; for (let k = 0; k < v.length; k += 2) o.push(t(v[k] * U, v[k + 1] * U)); if (n) return o; const at = v.findIndex((x, k) => k % 6 === 0 && x === EDGE[0] && v[k + 1] === EDGE[1]) / 2, [A, B] = rim(q).map((c) => c.map((p) => p.map((x) => x * U))); return [...o.slice(0, at), ...A, ...B.slice(1), ...o.slice(at + 4)] }) }, row = (l) => { let n = 0; return () => l[n++ % l.length] }, base = all({}).map((o, n) => ({ v: o.flat(), closed: d[n].closed }))
  return f.outline(base, { fill: f.parts[1].fill, hint: 'upper', shape: K.map(([t, q, c]) => [t, row(all(q).flat()), ...(c ? [c] : [])]) }) }
// the two dark folds: what sinks presses them thicker and longer, what springs up draws them thin and short. They hang on the outline at the back, there they stay as they are
const MID = { 21: [[9.9, 34], [18, 38], [29, 39.7]], 22: [[9.5, 46.8], [18, 50.4], [28.5, 51.9]] }
const line = ([a, b, c], x) => a[1] * (x - b[0]) * (x - c[0]) / (a[0] - b[0]) / (a[0] - c[0]) + b[1] * (x - a[0]) * (x - c[0]) / (b[0] - a[0]) / (b[0] - c[0]) + c[1] * (x - a[0]) * (x - b[0]) / (c[0] - a[0]) / (c[0] - b[0])
const dent = (i, q) => { const g = pose(q), s = (q.sag ?? 0) / 7.5, m = MID[i]; return table(f.parts[i].d, (x, y) => { const c = line(m, x), far = step(10, 19, x); return g(x + s * 4 * step(10, 28, x) + s * max(0, x - 28), c + (y - c) * (1 + s * far * (s < 0 ? 1.1 : i === 22 ? 1.7 : 1)) + s * 1.2 * step(16, 31, x)) }) }
// the leather over the ball of the foot folds. At rest the fold lies whole behind the lowest strand of the laces; the deeper the sole bends, the further it slides out from under it and the thicker it gets. Its upper end runs along the outline, which dips there
const mixed = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u), upTo = (c, u) => { const [a, b, e, g] = c, h = mixed(a, b, u), i = mixed(b, e, u), j = mixed(e, g, u), k = mixed(h, i, u), l = mixed(i, j, u); return [a, h, k, mixed(k, l, u)] }, from = (c, u) => upTo([...c].reverse(), 1 - u).reverse(), between = (c, a, b) => from(upTo(c, b), a / b)
const EDGE = f.parts[1].d[0].v.slice(12, 20), HID = [[85.9, 75.6], [81, 77.8], [76, 82.2], [72, 83.6]], OUT = [[90.2, 76.6], [88.8, 82], [84.6, 86.6], [78.4, 89.6]]
const open = (q) => step(3, 24, q.flex ?? 0)
// the outline there, in two pieces that meet at the fold
const rim = (q) => { const o = open(q), t = table(f.parts[1].d, pose(q)), seg = [0, 2, 4, 6].map((k) => t(EDGE[k] * U, EDGE[k + 1] * U).map((v) => v / U)), m = .93 - .43 * o, A = upTo(seg, m), B = from(seg, m), l = Math.hypot(B[1][0] - A[2][0], B[1][1] - A[2][1]) || 1, n = [(B[1][1] - A[2][1]) / l, -(B[1][0] - A[2][0]) / l], s = n[1] > 0 ? 1 : -1, w = 1.5 * o, dip = (p, k) => [p[0] + n[0] * s * w * k, p[1] + n[1] * s * w * k]
  return [[A[0], A[1], dip(A[2], .75), dip(A[3], 1)], [dip(B[0], 1), dip(B[1], .75), B[2], B[3]]] }
const fold = (q) => { const o = open(q), g = pose(q), [A, B] = rim(q), k = .3 * (.35 + .65 * o), a = from(A, 1 - k), b = upTo(B, min(.9, k)), c = HID.map((p, i) => mixed(p, OUT[i], o)), W = .75 + 1.85 * o, T = .65 + 1.35 * o
  const side = (k, w) => { const a = c[max(0, k - 1)], b = c[min(3, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [c[k][0] - (b[1] - a[1]) / l * w, c[k][1] + (b[0] - a[0]) / l * w] }, end = c[3], d = [end[0] - c[2][0], end[1] - c[2][1]].map((v, _, m) => v / Math.hypot(...m) * T * 1.33)
  const L = side(3, T), R = side(3, -T), r = [side(1, W), side(2, T * 1.1), L, [L[0] + d[0], L[1] + d[1]], [R[0] + d[0], R[1] + d[1]], R, side(2, -T * 1.1), side(1, -W)].map((p) => g(...p))
  return [a[0], a[1], a[2], a[3], b[1], b[2], b[3], ...r, a[0]] }
const creases = () => { const ds = [21, 22].map((i) => big(f.parts[i].d)), all = (q) => [...[21, 22].flatMap((i, n) => { const t = dent(i, q); return ds[n].flatMap(({ v }) => v.filter((_, k) => k % 2 === 0).map((x, k) => t(x, v[k * 2 + 1]))) }), ...fold(q).map((p) => p.map((v) => v * U))], row = (l) => () => l[n++ % l.length]; let n = 0
  const text = (l) => { const v = l.slice(-16).flat(); return [...ds.flat(), { v, closed: true }] }
  return f.outline(text(all({})), { fill: '#4e342e', hint: 'creases', shape: K.map(([t, q, c]) => [t, row(all(q)), ...(c ? [c] : [])]) }) }
// metal does not bend: a hook goes along with the leather under it and turns with it
const ride = (i, hint) => { const { cx, cy } = f.parts[i].box, at = (q) => { const g = pose(q), a = g(cx, cy), b = g(cx + 3, cy + 1); return [a[0] - cx, a[1] - cy, (Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.atan2(1, 3)) * 180 / PI] }, e = (c) => (c ? [c] : [])
  return f.group(hint, { pivot: [cx * U, cy * U], move: K.map(([t, q, c]) => [t, ...at(q).slice(0, 2).map((v) => v * U), ...e(c)]), turn: K.map(([t, q, c]) => [t, at(q)[2], ...e(c)]) }, f.outline(big(f.parts[i].d), { fill: f.parts[i].fill, hint })) }
// a lace is held at both ends, what lies between them lifts and falls late, each as loose as it is
const LOOSE = { 6: .4, 7: .5, 8: .4, 9: .04, 10: .7, 11: 1, 12: .8, 13: 1.15, 14: .9 }
const laces = (list, stroke) => { const d = list.flatMap((i) => f.parts[i].d), at = new Map(); for (const i of list) { const v = f.parts[i].d[0].v; for (let k = 0; k < v.length; k += 2) at.set(v[k] + ',' + v[k + 1], i) }
  let near = list[0]; const off = ({ slack = 0, ...q }) => (x, y) => { near = at.get(x + ',' + y) ?? near; const v = f.parts[near].d[0].v, a = [v[0], v[1]], b = near === 9 ? [87, 75] : [v.at(-2), v.at(-1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = min(1, max(0, ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / l / l)), w = slack * LOOSE[near] * 4 * u * (1 - u); return pose(q)(x + w * .25, y - w) }
  return f.outline(big(d), { stroke, width: 3.067 * U, hint: 'laces', shape: keep(d, [...UPPER, 'slack'], off) }) }
// the whole: about the ball while the toe stays on the ground, about the heel once that has struck
const onHeel = (d) => { const [x, y] = about(HEEL, d)(...BALL); return [x - BALL[0], y - BALL[1]] }, hit = onHeel(-13)
const TURN = track([[0, 0], [18, 0], P(29), [OFF, TOP, pace(OFF), 0], [39.5, 24], [43, 14.5], [47.5, -1], [51.5, -9], [55, -13, -.7, 0], [59, 0, 5.5, 0], [100, 0]])
const X = track([[0, 0], [OFF, 0], [41.5, -7.5], [46.5, -1], [51, 4.7], [55, hit[0], -.9, 0], [59, 0], [100, 0]])
const Y = track([[0, 0], [OFF, 0, 0, -3], [39.5, -7.7], [45, -12], [50, -15], [55, hit[1], 1.2, 0], [59, 0, 6, 0], [100, 0]])
const go = (l, w) => l.map((k, i) => [k.t, ...w(k.v), ...(l[i + 1] ? [ease(k, l[i + 1])] : [])])
if (process.env.LOOK) { const all = [0, 1, 5].flatMap((i) => finer(f.parts[i].d).flatMap(({ v }) => { const o = []; for (let k = 2; k < v.length; k += 6) for (let u = 0; u < 1; u += .125) { const w = 1 - u, c = [w * w * w, 3 * w * w * u, 3 * w * u * u, u * u * u]; o.push([0, 1].map((a) => c[0] * v[k - 2 + a] + c[1] * v[k + a] + c[2] * v[k + 2 + a] + c[3] * v[k + 4 + a])) } return o }))
  const bez = (id, u) => { const [y1, y2] = (id ?? 'e0_1').slice(1).split('_').map(Number); return 3 * (1 - u) ** 2 * u * y1 + 3 * (1 - u) * u * u * y2 + u ** 3 }
  for (let n = 0; n <= 66; n++) { const t = n / 66 * 100; if (t < 30 || t > 64) continue; const k = K.findLastIndex((q) => q[0] <= t), a = K[k], b = K[k + 1] ?? a, u = b === a ? 0 : bez(a[2]?.startsWith('e') ? a[2] : 'e0_1', (t - a[0]) / (b[0] - a[0])), q = Object.fromEntries(UPPER.map((c) => [c, (a[1][c] ?? 0) + u * ((b[1][c] ?? 0) - (a[1][c] ?? 0))])), g = pose(q), T = speed(TURN, t), x = speed(X, t), y = speed(Y, t), at = (p) => { const r = about(BALL, T)(...g(...p)); return [r[0] + x, r[1] + y] }, pts = all.map(at), xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), low = ys.indexOf(max(...ys)); console.log(t.toFixed(1).padStart(5), 'turn', T.toFixed(1).padStart(5), 'flex', q.flex.toFixed(1).padStart(5), 'x', x.toFixed(1).padStart(5), 'y', y.toFixed(1).padStart(5), '| left', min(...xs).toFixed(1).padStart(5), 'right', max(...xs).toFixed(1).padStart(5), 'top', min(...ys).toFixed(1).padStart(5), 'low', max(...ys).toFixed(1).padStart(5), 'at', xs[low].toFixed(0), '| toe', at([123, 97]).map((v) => v.toFixed(1)).join(' '), 'heel', at(HEEL).map((v) => v.toFixed(1)).join(' ')) } }
f.save(`<g transform="scale(${1 / U})">`, f.group('carry', { move: go(X, (v) => [v * U, 0]) }, f.group('lift', { move: go(Y, (v) => [0, v * U]) }, f.group('roll', { pivot: BALL.map((v) => v * U), turn: go(TURN, (v) => [v]) },
  part(0, SHAFT), upper(), part(3, ['flex']), ride(4, 'heel'), creases(), ...sole(),
  laces([6, 7, 8, 9], '#c62828'), laces([10, 11, 12, 13, 14], '#f44336'), part([15, 23, 24], SHAFT), [16, 17, 18, 19, 20].map((i) => ride(i, 'hook'))))), '</g>')
// lighter file: whole numbers, the usual curve said once for each movement, moments that show the same written once (where nothing moves until the next moment the curve does not matter)
const file = new URL('../raw/boot.svg', import.meta.url), curve = 'cubic-bezier(.33,0,.67,1)'
// a place and a turn at the same moments are one movement
const both = (s) => { const at = (id) => new RegExp(`@keyframes ${id} \\{\n([\\s\\S]*?)\n\\}\n`).exec(s); return [...s.matchAll(/animation: ([\w-]+) var\(--time\) linear, ([\w-]+) var\(--time\) linear/g)].reduce((t, [all, a, b]) => { const [A, B] = [a, b].map((i) => at(i)[1].split('\n')); if (A.length !== B.length) return t; const rows = A.map((l, i) => l.replace(/ \{ /, ` { ${/rotate: [^;}]*?(?=;| \})/.exec(B[i])[0]}; `)); return t.replace(all, `animation: ${a} var(--time) linear`).replace(at(b)[0], '').replace(at(a)[0], `@keyframes ${a} {\n${rows.join('\n')}\n}\n`) }, s) }
const light = both(readFileSync(file, 'utf8')).replace(/path\("([^"]+)"\)/g, (_, d) => `path("${text(cubic(d), 1)}")`).replace(/ d="([^"]+)"/g, (_, d) => ` d="${text(cubic(d), 1)}"`).replaceAll('; animation-timing-function: cubic-bezier(0.4, 0, 0.5, 1)', '').replaceAll('; animation-timing-function: cubic-bezier(.33, 0, .67, 1)', '').replace(/translate: ([-\d.]+)px ([-\d.]+)px/g, (_, x, y) => `translate: ${Math.round(x)}px ${Math.round(y)}px`).replace(/rotate: ([-\d.]+)deg/g, (_, d) => `rotate: ${+(+d).toFixed(1)}deg`).replaceAll(' var(--time) linear', ` var(--time) ${curve}`)
  .replace(/(@keyframes [\w-]+) \{\n([\s\S]*?)\n\}(?=\n)/g, (_, a, b) => { const m = new Map(), rows = b.split('\n'), plain = (l) => l.slice(l.indexOf(' {') + 3, -2).replace(/; animation-timing.*/, ''); for (const [n, l] of rows.entries()) { const i = l.indexOf(' {'), rest = n + 1 === rows.length || plain(rows[n + 1]) === plain(l), k = (rest ? rows.findLast((q, j) => plain(q) === plain(l) && j < rows.length - 1 && plain(rows[j + 1]) !== plain(q)) ?? l : l).replace(/^.*? \{ /, '').slice(0, -2).replace(/([:;,]) /g, '$1').replace(/\b0(?=\.\d)/g, ''); m.set(k, [...(m.get(k) ?? []), l.slice(0, i)]) } return `${a} {\n${[...m].map(([k, v]) => `${v.join(',')}{${k}}`).join('\n')}\n}` })
writeFileSync(file, light); console.log('boot, light:', light.length, 'bytes')
