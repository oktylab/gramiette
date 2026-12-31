import { readFileSync, writeFileSync } from 'node:fs'
import { food, curves } from '../tools/stage.mjs'
import { cubic, text } from '../tools/cubic.mjs'
const N = 100 // pictures in the loop, at 30 a second; every moment below is a picture
const f = food('croissant', { seconds: +(N / 30).toFixed(3), story: 'It is eaten from tip to tip in three bites that show its rolled layers, then a triangle of dough slides in, its wide side turns over and rolls on to the tip, the swing bends the roll into a crescent, and it puffs up golden.' })
for (const p of f.parts) p.fill = p.fill.replace('svgid', 'SVGID') // the kit writes fills small, the lights keep Google's own ids
Object.assign(curves, { drop: 'cubic-bezier(0.333, 0, 0.667, 0.333)', shot: 'cubic-bezier(0.4, 0.05, 0.75, 0.6)', brake: 'cubic-bezier(0.15, 0.6, 0.5, 1)' })
const T0 = (k) => +((k / N) * 100).toFixed(2), time = (list) => list.map((k) => [T0(k[0]), ...k.slice(1)])
const mix = (a, b, k) => a + (b - a) * k, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), RAD = Math.PI / 180

// ---- the croissant in its own measure: u counts the turns of dough from the middle (0) to the tips (4), a band lies at every whole number; v goes across from the back (0) to the inner bend (1)
const RIBS = [[-4, [67, 117.3], [71.6, 109]], [-3.5, [45, 122], [68, 103]], [-3, [25, 110.2], [61.5, 101]], [-2.5, [10.5, 98], [63.2, 97]], [-2, [9.6, 80.4], [60, 92]], [-1.5, [4, 62], [64.4, 87]], [-1, [16.3, 36.5], [64, 80.5]], [0, [36, 13.5], [76.5, 75]], [1, [59.8, 11.2], [84.6, 64.6]], [1.5, [77, 7.8], [90, 66]], [2, [94.6, 19.1], [95.6, 63]], [2.5, [108, 24.5], [100, 66]], [3, [117, 40.4], [104.6, 67.5]], [3.5, [124.5, 58], [105, 74]], [4, [119.2, 77.3], [110, 79.4]]]
const along = (k, i, u) => { const K = RIBS, n = K.length, q = clamp(u, -4, 4); let j = 0; while (j < n - 2 && K[j + 1][0] <= q) j++; const a = K[j], b = K[j + 1], h = b[0] - a[0], t = (q - a[0]) / h, m = (z) => (z === 0 ? (K[1][k][i] - K[0][k][i]) / (K[1][0] - K[0][0]) : z === n - 1 ? (K[n - 1][k][i] - K[n - 2][k][i]) / (K[n - 1][0] - K[n - 2][0]) : (K[z + 1][k][i] - K[z - 1][k][i]) / (K[z + 1][0] - K[z - 1][0])), t2 = t * t, t3 = t2 * t
  return (2 * t3 - 3 * t2 + 1) * a[k][i] + (t3 - 2 * t2 + t) * h * m(j) + (3 * t2 - 2 * t3) * b[k][i] + (t3 - t2) * h * m(j + 1) + (u - q) * (u > 4 ? m(n - 1) : u < -4 ? m(0) : 0) }
const rib = (u) => [[along(1, 0, u), along(1, 1, u)], [along(2, 0, u), along(2, 1, u)]]
const real = (u, v) => { const [o, i] = rib(u); return [mix(o[0], i[0], v), mix(o[1], i[1], v)] }
const measure = (x, y) => { let best, last; const g = (u) => { const [o, i] = rib(u), a = i[0] - o[0], b = i[1] - o[1], l = a * a + b * b; return [((x - o[0]) * b - (y - o[1]) * a) / l, ((x - o[0]) * a + (y - o[1]) * b) / l] }
  for (let u = -5.2; u <= 5.2; u += .02) { const c = g(u)[0]; if (last !== undefined && c * last <= 0) { let a = u - .02, b = u; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; g(m)[0] * last <= 0 ? (b = m) : (a = m) } const v = g(b)[1], far = Math.abs(v - .5); if (!best || far < best[2]) best = [b, v, far] } last = c } if (!best) throw new Error('no place for ' + x + ' ' + y); return best }

// ---- the same dough raw: a straight spindle that lies aslant, and everything between the two
const LIE = -42 * RAD, UP = [Math.sin(LIE), -Math.cos(LIE)], M = 3.4 // UP: where it rolls to; M: how many turns
const curve = (p) => (x) => { x = Math.abs(x); let j = 0; while (j < p.length - 2 && p[j + 1][0] <= x) j++; const m = (z) => (z === 0 ? 0 : z === p.length - 1 ? (p[z][1] - p[z - 1][1]) / (p[z][0] - p[z - 1][0]) : (p[z + 1][1] - p[z - 1][1]) / (p[z + 1][0] - p[z - 1][0])), a = p[j], b = p[j + 1], h = b[0] - a[0], t = Math.min(1, (x - a[0]) / h), over = Math.max(0, x - b[0]); return (2 * t ** 3 - 3 * t * t + 1) * a[1] + (t ** 3 - 2 * t * t + t) * h * m(j) + (3 * t * t - 2 * t ** 3) * b[1] + (t ** 3 - t * t) * h * m(j + 1) + over * m(p.length - 1) }
const lengthOf = curve([[0, 0], [1, 15], [2, 29], [3, 42], [4, 53]]), thick = curve([[0, 17], [1, 15], [2, 11.8], [3, 8.8], [4, 6]])
lengthOf(1)
const place = (u) => Math.sign(u) * (Math.abs(u) < 1 ? 15 * Math.abs(u) : lengthOf(u))
const dent = (x) => { let d = 0; for (const z of [1, 2, 3]) d = Math.max(d, Math.exp(-(((x - z) / .17) ** 2))); return d }
// one state: m turns still to come, k bent, p puffed up, at: where its middle lies, wide: how long it is
const STEP = .02, mids = (u) => real(u, .5)
const state = ({ m = 0, k = 1, p = 1, at, wide = 1, much = 1 }) => {
  const n = 5.4 / STEP, line = { 0: at }, dirs = {}, ang = (u) => { const a = mids(u - .01), b = mids(u + .01); let t = Math.atan2(b[1] - a[1], b[0] - a[0]); if (t > 2.2) t -= 2 * Math.PI; return [t, Math.hypot(b[0] - a[0], b[1] - a[1]) / .02] }
  for (const w of [-1, 1]) for (let i = 1; i <= n; i++) { const u = w * (i - .5) * STEP, [t, l] = ang(u), a = mix(LIE, t, k), q = mix((Math.abs(place(u + .01) - place(u - .01)) / .02) * wide, l, Math.min(1, mix(k * .5, 1, p))), b = line[w * (i - 1)]; line[w * i] = [b[0] + w * Math.cos(a) * q * STEP, b[1] + w * Math.sin(a) * q * STEP] }
  return (u, v, x = u) => { u = clamp(u, -5.3, 5.3); const i = Math.floor(u / STEP), t = u / STEP - i, a = line[i], b = line[i + 1] ?? a, c = [mix(a[0], b[0], t), mix(a[1], b[1], t)], [o, e] = rib(u), full = Math.hypot(e[0] - o[0], e[1] - o[1]), lean = ang(u)[0], th = mix(LIE, lean, k), across = Math.atan2(e[1] - o[1], e[0] - o[0]); let off = across - lean - Math.PI / 2; while (off > Math.PI) off -= 2 * Math.PI; while (off < -Math.PI) off += 2 * Math.PI
    const q = Math.abs(u), end = q < CAP ? 1 : Math.sqrt(Math.max(0, 1 - ((q - CAP) / (TIP - CAP)) ** 2)), raw = 2 * thick(Math.max(q, (4 * m) / M)) * (1 - .1 * dent(Math.abs(x))) * end * mix(.24, 1, clamp((M - m) / .7, 0, 1)), H = mix(raw, full, p) * much, dir = th + Math.PI / 2 + off * Math.min(1, k); return [c[0] + Math.cos(dir) * H * (v - .5), c[1] + Math.sin(dir) * H * (v - .5)] } }
// where the turn x of the finished roll lies while m turns are still to come: every band has come in from the tip
const CAP = 3.35, TIP = 4.2, turned = (x, m, raw, band) => { const q = Math.abs(x), y = q < 1 && !band ? q * (1 + m) : q + m, z = y < CAP ? y : CAP + (TIP - CAP) * (1 - Math.exp(-(y - CAP) / (TIP - CAP))); return Math.sign(x) * mix(q, z, raw) }

// ---- Google's parts, cut into short pieces and measured
const split = (d, long) => d.map((q) => { const v = [q.v[0], q.v[1]]; let x = v[0], y = v[1]; for (let i = 2; i < q.v.length; i += 6) { const c = [x, y, ...q.v.slice(i, i + 6)], l = Math.hypot(c[6] - x, c[7] - y), n = Math.max(1, Math.ceil(l / long)); let rest = c; for (let j = 0; j < n; j++) { const t = 1 / (n - j), L = (a, b) => [mix(a[0], b[0], t), mix(a[1], b[1], t)], P = [0, 2, 4, 6].map((z) => [rest[z], rest[z + 1]]), a = L(P[0], P[1]), b = L(P[1], P[2]), e = L(P[2], P[3]), g = L(a, b), h = L(b, e), o = L(g, h); v.push(...(t === 1 ? [...P[1], ...P[2], ...P[3]] : [...a, ...g, ...o])); rest = [...o, ...h, ...e, ...P[3]] } x = c[6]; y = c[7] } return { v, closed: true } })
const parts = f.parts.map((p) => ({ ...p, d: split(p.d, p.i === 0 ? 15 : p.i === 11 ? 16 : 99) }))
for (const p of parts) p.uv = p.d.map((q) => { const o = []; for (let i = 0; i < q.v.length; i += 2) o.push(measure(q.v[i], q.v[i + 1]).slice(0, 2)); return o })
const BAND = { 12: -2, 13: -3, 14: -1, 15: 1, 16: 2, 17: 3 }
// where a point of part i lies in a state
const gentle = (pts) => { const n = pts.length, dir = pts.map((_, i) => { const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], q = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / q, (b[1] - a[1]) / q] }), out = [pts[0]]; for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = pts[i], b = pts[j], h = Math.hypot(b[0] - a[0], b[1] - a[1]) * .36; out.push([a[0] + dir[i][0] * h, a[1] + dir[i][1] * h], [b[0] - dir[j][0] * h, b[1] - dir[j][1] * h], b) } return out }
// raw, both ends are one round tip
const ENDS = { 0: { 8: [-3.2, .93], 9: [-4.3, .95], 10: [-8, .5], 11: [-4.4, .03], 12: [-3.55, 0], 43: [3.6, 0], 44: [4.4, .03], 0: [8, .5], 1: [4, .95] }, 11: { 8: [3.6, .62], 9: [4.5, .62], 10: [8, .5], 11: [4.3, 1], 22: [-3, 1], 23: [-4.4, 1], 24: [-8, .5], 25: [-4.4, .62], 26: [-3.3, .62] } }
const put = (i, s) => { const F = state(s), { m = 0, k = 1, p = 1 } = s, raw = 1 - Math.min(1, p), list = parts[i].uv[0], z = BAND[i]
  const body = i === 0 || i === 11
  const all = list.map(([u, v], j) => { if (z) { u += Math.sign(z) * raw * .4 * (.5 - v); v = mix(v, clamp(v, -.03, .99), raw) } else if (body) { const [x, y] = ENDS[i][Math.round(j / 3) % ((list.length - 1) / 3)] ?? [u, i === 0 ? (v < .25 ? 0 : .93) : v > .86 ? 1 : .62]; v = mix(v, y, raw); return F(mix(u, turned(x, m, 1), raw), v, mix(u, x, raw)) } return F(turned(u, m, raw, z), v, u) })
  if (!body || !raw) return all
  const soft = gentle(all.filter((_, j) => j % 3 === 0 && j < all.length - 1)); return all.map((q, j) => (soft[j] ? [mix(q[0], soft[j][0], raw), mix(q[1], soft[j][1], raw)] : q)) }
const same = (i) => { const pts = put(i, { at: mids(0) }), v = parts[i].d[0].v; let far = 0; pts.forEach((p, j) => { far = Math.max(far, Math.hypot(p[0] - v[2 * j], p[1] - v[2 * j + 1])) }); return far }
if (process.env.CHECK) console.log('from Google:', parts.map((p) => same(p.i).toFixed(2)).join(' '))

// ---- moments: three bites and the last one, the sheet slides in and stops, it is rolled up, bent, puffed up, done
const B1 = 6, B2 = 15, B3 = 24, GONE = 33, IN = 36, STOP = 42, ROLLED = 60, BENT = 68, HOT = 69, PUFF = 79
const only = (hint, a, b, ...kids) => f.group(hint, { fade: time([[0, 0, 'hold'], [a, 1, 'hold'], [b, 0, 'hold'], [N, 0]]) }, ...kids)

// ---- the way of the dough: how far it is rolled, bent and puffed up in every picture
const START = [87.5, 88], WAY = 58, smooth = (t) => t * t * (3 - 2 * t), walk = (list, t) => { let i = 1; while (i < list.length - 1 && list[i][0] < t) i++; const [a, x] = list[i - 1], [b, y, e = smooth] = list[i], q = e(clamp((t - a) / (b - a), 0, 1)); return Array.isArray(x) ? x.map((v, j) => mix(v, y[j], q)) : mix(x, y, q) }
const turnsLeft = (t) => { const q = clamp((t - STOP) / (ROLLED - STOP), 0, 1); return M * (1 - (.45 * smooth(q) + .55 * q ** 1.25)) }
const rolledAt = (m) => { const q = 1 - m / M; return [START[0] + UP[0] * WAY * q, START[1] + UP[1] * WAY * q] }
const dough = (t) => { const m = turnsLeft(t), k = walk([[ROLLED - 3, 0], [65, .78, (q) => q ** 1.3], [BENT, 1.07, (q) => 1 - (1 - q) ** 2], [72, 1]], t), p = walk([[HOT, 0], [PUFF, 1, (q) => smooth(q) * .5 + (1 - (1 - q) ** 2) * .5]], t)
  return { m, k, p, wide: mix(.87, 1, clamp((t - STOP) / 14, 0, 1)), at: t <= ROLLED - 1 ? rolledAt(m) : walk([[ROLLED - 1, rolledAt(turnsLeft(ROLLED - 1))], [64, [44.5, 38.5], (q) => 1 - (1 - q) ** 1.6], [70, mids(0)]], t) } }
// outlines that change, written in tenths so that the file stays small: [picture, outlines (nothing: as at rest)]; as at rest until it is gone, and again from the last picture on
const sheets = [], tenths = (list, r = 1) => list.map((pts) => { const q = (z) => Math.round(z * 10 * r); let x = q(pts[0][0]), y = q(pts[0][1]), out = `M${x / r} ${y / r}c`; const n = []; for (let i = 1; i < pts.length; i += 3) { for (let j = 0; j < 3; j++) n.push((q(pts[i + j][0]) - x) / r, (q(pts[i + j][1]) - y) / r); x = q(pts[i + 2][0]); y = q(pts[i + 2][1]) } return out + n.map((v) => String(+v.toFixed(2)).replace(/^(-?)0\./, '$1.')).join(' ') + 'Z' }).join('')
const track = (hint, fill, still, keys, end) => { const at = (k) => T0(k) + '%', rest = tenths(still, 10); if (!sheets.some((z) => z.startsWith(`@keyframes croissant-${hint}-shape`))) sheets.push(`@keyframes croissant-${hint}-shape {\n${end ? `0%, ${at(end)}, 100%` : '0%, 100%'} { d: path("${rest}"); animation-timing-function: steps(1, end) }\n${keys.map(([t, l, h], i) => `${i ? '' : at(t[0]) + ', '}${at(i ? t : t[1])} { d: path("${tenths(l)}")${h ? '; animation-timing-function: steps(1, end)' : ''} }`).join('\n')}\n}`); sheets.push(`.croissant-${hint} { ${fill ? `fill: ${fill}; ` : ''}animation: croissant-${hint}-shape var(--time) linear }`); return `<path class="croissant-${hint}" d="${rest}"/>` }
const pts = (i) => { const v = parts[i].d[0].v, o = []; for (let j = 0; j < v.length; j += 2) o.push([v[j], v[j + 1]]); return o }
const KEYS = [45, 48, 51, 54, 57, 60, 62, 64, 66, BENT, 70, 72, 74, 76]
const shaped = (hint, ids) => track(hint, '', ids.map(pts), [[[GONE, STOP], ids.map((i) => put(i, dough(STOP)))], ...KEYS.map((k) => [k, ids.map((i) => put(i, dough(k)))])], PUFF)
// colours that change: the outlines inside take their fill from the group
const tinted = (hint, raw, gold, a, b, kid) => { sheets.push(`.croissant-${hint}-tint { fill: ${gold}; animation: croissant-${hint}-colour var(--time) linear }\n@keyframes croissant-${hint}-colour {\n0%, ${T0(b)}%, 100% { fill: ${gold}; animation-timing-function: steps(1, end) }\n${T0(GONE)}%, ${T0(a)}% { fill: ${raw} }\n}`); return `<g class="croissant-${hint}-tint" transform="scale(.1)">${kid}</g>` }
const DOUGH = '#ffdfa3', SHADE = '#f0bd74', LIP = '#fff1cf', DEEP = '#cf7118'
// once it has its full size the crust browns, the tips first; the shines come last
const brown = (a, b, ...k) => f.group('light', { fade: time([[0, 1, 'hold'], [GONE, 0, 'hold'], [a, 0, 'even'], [b, 1, 'hold'], [N, 1]]) }, ...k)
const shine = (i, a) => { const v = parts[i].d[0].v, b = f.parts[i].box, low = [b.x + b.w * (i === 2 ? .5 : .12), b.bottom - b.h * .1], tiny = (x, y) => [mix(low[0], x, .16), mix(low[1], y, .16)]; return brown(a, a + 2, f.part(i, { hint: 'shine', shape: time([[0, null, 'hold'], [GONE, tiny, 'hold'], [a, tiny, 'brake'], [a + 6, null], [N, null]]) })) }

// ---- the bites. A cut runs across the roll along a rib; t is how far from it, away from what is left
const frame = (u) => { const [o, i] = rib(u), l = Math.hypot(i[0] - o[0], i[1] - o[1]), n = [(i[1] - o[1]) / l, -(i[0] - o[0]) / l]; return (v, t) => [mix(o[0], i[0], v) + n[0] * t, mix(o[1], i[1], v) + n[1] * t] }
const w2 = (p) => p.map((x) => x.toFixed(2)).join(' ')
const teeth = (P, deep) => P.slice(1).map(([x, y], i) => { const [a, b] = P[i], l = Math.hypot(x - a, y - b), nx = -(y - b) / l * deep[i], ny = (x - a) / l * deep[i]; return `C${w2([a + (x - a) * .2 + nx, b + (y - b) * .2 + ny])} ${w2([a + (x - a) * .8 + nx, b + (y - b) * .8 + ny])} ${w2([x, y])}` }).join('')
const CUTS = [
  { u: 2.42, from: B1, till: B2, near: [[-.02, 1], [.3, -4.5], [.7, -3.4], [1.03, 1.5]], nd: [3.2, 3.8, 2.6], far: [[1.03, 1.5], [.66, 7.6], [.27, 7], [-.02, 1]], fd: [-1.4, -1.8, -1.2] },
  { u: .28, from: B2, till: B3, near: [[-.02, 1], [.24, -6.5], [.66, -7], [1.02, 1]], nd: [3.6, 5.4, 3.6], far: [[1.02, 1], [.76, 8.4], [.36, 10], [-.02, 1]], fd: [-1.6, -2.4, -2] },
  { u: -1.6, from: B3, till: GONE, near: [[-.01, 1], [.36, -5.6], [.72, -5], [1.02, 1]], nd: [4.4, 3.4, 3], far: [[1.02, 1], [.7, 7.6], [.3, 8.4], [-.01, 1]], fd: [-1.4, -2.4, -1.6] }]
const CRUMB = '#ffecc6', LAYER = '#f2c27c', PORE = '#e6a758'
const face = (c, hint) => { const q = frame(c.u), P = c.near.map((a) => q(...a)), Q = c.far.map((a) => q(...a)), near = teeth(P, c.nd), far = teeth(Q, c.fd), all = `M${w2(P[0])}${near}${far}Z`, tall = Math.hypot(P[3][0] - P[0][0], P[3][1] - P[0][1])
  const mid = (v) => .8, wind = []; for (let a = 0; a <= 4.1 * Math.PI; a += Math.PI / 4) { const r = .74 - .62 * a / (4.1 * Math.PI); wind.push(q(.5 + Math.cos(a - .6) * r * .5, .8 + Math.sin(a - .6) * r * (tall / 9 + 1.4))) }
  const n = wind.length, soft = `M${w2(wind[0])}` + wind.slice(1).map((b, i) => { const a = wind[i], z = wind[Math.max(0, i - 1)], y = wind[Math.min(n - 1, i + 2)]; return `C${w2([a[0] + (b[0] - z[0]) / 6, a[1] + (b[1] - z[1]) / 6])} ${w2([b[0] - (y[0] - a[0]) / 6, b[1] - (y[1] - a[1]) / 6])} ${w2(b)}` }).join('')
  return only('face', c.from, c.till, f.outline(all, { fill: CRUMB, hint: 'crumb' }), f.window('face', f.outline(all, { fill: '#ffffff', hint: 'seen' }), [f.outline(`M${w2(Q[0])}${far}`, { stroke: DEEP, width: 3.2, hint: 'rim' }), f.outline(soft, { stroke: LAYER, width: tall / 26 + .6, hint: 'layer' })])) }
const keep = (c) => { const q = frame(c.u), P = c.near.map((a) => q(...a)); return `M${w2(P[0])}${teeth(P, c.nd)}L${w2(q(2.6, 0))}L${w2(q(2.6, -170))}L${w2(q(-1.6, -170))}L${w2(q(-1.6, 0))}Z` }
const listOf = (d) => { const v = cubic(d)[0].v, o = []; for (let i = 0; i < v.length; i += 2) o.push([v[i], v[i + 1]]); return o }
const open = listOf('M-200 -200' + 'C-100 -200 0 -200 100 -200'.repeat(3) + 'L300 -200L300 300L-200 300L-200 0Z')
const left = `<g transform="scale(.1)">${track('left', '#ffffff', [open], [...CUTS.map((c, i) => [i ? c.from : [c.from, c.from + .5], [listOf(keep(c))], 1]), [GONE, [open], 1]])}</g>`
const pulled = (...k) => f.group('pull', { pivot: [34, 88], turn: time([[0, 0], [B1 - 2, -.6, 'even'], [B1, 0, 'brake'], [B1 + 1.6, 3.4], [B1 + 5, -1], [B1 + 7, 0], [B2 - 1, 0, 'even'], [B2, .6, 'brake'], [B2 + 1.6, 5], [B2 + 5, -1.4], [B2 + 7, 0], [B3 - 1, 0], [B3, 1, 'brake'], [B3 + 1.8, -7], [B3 + 5, 1.6], [B3 + 7.5, 0], [N, 0]]) }, ...k)

// ---- flakes of crust: thin and bent, light above and dark below, each its own; they fall out over the lower edge
const flake = (hint, at, land, u, v, over, high, turn, back, front) => { const c = real(u, v), up = Math.sqrt(high), down = Math.sqrt(140 - c[1] + high), top = at + (land - at) * up / (up + down), move = (d) => cubic(d).map((q) => ({ ...q, v: q.v.map((z, i) => z + c[i % 2]) }))
  return only(hint, at, land, f.group(hint + '-side', { move: time([[0, 0, 0], [at, 0, 0, 'even'], [land, over, 0, 'hold'], [N, 0, 0]]) }, f.group(hint + '-fall', { move: time([[0, 0, 0], [at, 0, 0, 'rise'], [top, 0, -high, 'drop'], [land, 0, 140 - c[1], 'hold'], [N, 0, 0]]) }, f.group(hint + '-turn', { pivot: c, turn: time([[0, 0], [at, 0, 'even'], [land, turn, 'hold'], [N, 0]]) }, f.outline(move(back), { fill: DEEP, hint: 'under' }), f.outline(move(front), { fill: '#fbbd5c', hint: 'over' }))))) }
const LONG = ['M-7 1.5C-5.5 -2.6 -1 -4.4 3.4 -3.2C5.8 -2.6 7.2 -.8 7.4 1C5 .4 3.4 1.6 1.4 1.2C-1.4 .8 -3.6 3.2 -7 1.5Z', 'M-7 1.5C-5.5 -2.6 -1 -4.4 3.4 -3.2C5.8 -2.6 7.2 -.8 7.4 1C4.4 -1.4 1.8 -.8 -.8 -.9C-3.2 -1 -4.6 1 -7 1.5Z']
const BROAD = ['M-4.6 -2.4C-1.6 -4.6 2.6 -3.6 5 -1C4 .4 4.6 1.8 3 2.6C1.2 2 .4 3.8 -1.4 3.4C-2.4 2 -4.2 2.2 -5 .8C-4.4 -.4 -5.2 -1.4 -4.6 -2.4Z', 'M-4.6 -2.4C-1.6 -4.6 2.6 -3.6 5 -1C3.6 -.8 3 .4 1.6 .4C0 0 -.8 1.6 -2.4 1C-3.2 0 -4.6 -.4 -4.6 -2.4Z']
const BIT = ['M-2.8 -.6C-1.4 -2.6 1.4 -2.2 3 -.4C2.2 1 .8 .8 0 1.8C-1.4 1.8 -2.6 .8 -2.8 -.6Z', 'M-2.8 -.6C-1.4 -2.6 1.4 -2.2 3 -.4C1.4 -.4 .4 .4 -.8 .3C-1.8 .2 -2.4 .2 -2.8 -.6Z']
const flakes = [flake('flake', B1, B1 + 9.5, 2.7, .2, 7, 2, 150, ...LONG), flake('bit', B1, B1 + 7, 2.7, .8, -9, 2, -210, ...BIT), flake('broad', B2, B2 + 10, .6, .15, 22, 2.5, 200, ...BROAD), flake('bit', B2, B2 + 7, .5, .85, 6, 2, 240, ...BIT), flake('long', B3, B3 + 8.5, -.9, .4, 13, 2, -170, ...LONG), flake('broad', GONE, GONE + 8, -2.2, .4, -9, 2, 140, ...BROAD), flake('bit', GONE, GONE + 6.5, -2.6, .8, 12, 3, -200, ...BIT)]

// ---- the sheet of dough in front of the roll, narrower with every turn. a: how far to the tip
const AXIS = [Math.cos(LIE), Math.sin(LIE)]
const sheetAt = (t, stretch = 0) => { const s = dough(t), m = s.m, w = place(4.05 * m / M) * s.wide, long = (WAY + 9) * m / M * (1 + stretch), P = (a, side) => { const b = w * (1 - a) * (1 + .22 * a) * side; return [s.at[0] + AXIS[0] * b + UP[0] * long * a, s.at[1] + AXIS[1] * b + UP[1] * long * a] }; return { P, w, long, m, r: thick((4 * m) / M) * mix(.24, 1, clamp((M - m) / .7, 0, 1)) } }
const sheetPts = (t, z) => { const { P } = sheetAt(t, z), S = (a, b, s) => [P(a + (b - a) / 3, s), P(a + (b - a) * 2 / 3, s), P(b, s)]; return [P(0, -1), ...S(0, .5, -1), ...S(.5, .9, -1), P(.98, -1), P(1.0, -.4), P(1.005, 0), P(1.0, .4), P(.98, 1), P(.9, 1), ...S(.9, .5, 1), ...S(.5, 0, 1)] }
const shadePts = (t, z) => { const { P, long, r } = sheetAt(t, z), a = Math.min(.96, (r + 4) / Math.max(4, long)), S = (a, b, s) => [P(a + (b - a) / 3, s), P(a + (b - a) * 2 / 3, s), P(b, s)], u = P(a, -1), v = P(a, 1); return [P(0, -1), ...S(0, a, -1), [mix(u[0], v[0], .33), mix(u[1], v[1], .33)], [mix(u[0], v[0], .67), mix(u[1], v[1], .67)], v, ...S(a, 0, 1)] }
const pull = (t) => walk([[STOP - 1, .05], [STOP, .09], [45, -.03], [48, 0]], t), SK = [45, 48, 51, 54, 57, 60]
const flat = (hint, name, how, fill) => track(hint, fill, [how(STOP, 0)], [[[IN, STOP], [how(STOP, pull(STOP))]], ...SK.map((t) => [t, [how(t, pull(t))]])])
const under = flat('sheet', '', sheetPts, DOUGH), sheet = only('sheet', IN, 60, `<g transform="scale(.1)"><g transform="translate(11 22)">${under.replace('croissant-sheet', 'croissant-sheet croissant-edge')}</g>${under}${flat('fold', '', shadePts, SHADE)}</g>`); sheets.push(`.croissant-edge { fill: ${SHADE} }`)
const body = [tinted('crust', DOUGH, f.parts[0].fill, HOT, PUFF, shaped('crust', [0])), brown(76, 80, f.part(3)), brown(76.5, 80.5, f.part([10, 7])), brown(77.5, 81.5, f.part([9, 4])), brown(78.5, 82.5, f.part([6, 5])), tinted('deep', SHADE, DEEP, HOT, PUFF, shaped('deep', [11])), tinted('lip', LIP, '#fcb94f', HOT, PUFF, shaped('lip', [12, 13, 14, 15, 16, 17])), brown(76, 81, f.part([13, 17])), brown(77.5, 82, f.part([12, 14, 15, 16])), shine(2, 80), shine(8, 81), shine(1, 82.5)]
const swell = (...k) => f.group('swell', { pivot: [58, 66], size: time([[0, 1, 1], [HOT + 4, 1, 1, 'glide'], [PUFF, 1.035, 1.035, 'glide'], [84, .994, .994], [88, 1, 1], [N, 1, 1]]) }, ...k)
const slide = (...k) => f.group('slide', { move: time([[0, 0, 0], [GONE, 0, 0, 'hold'], [IN - 1, 0, 0, 'hold'], [IN, 88, 96, 'brake'], [STOP, 0, 0], [N, 0, 0]]) }, ...k)
f.save(flakes, slide(sheet, f.group('body', { fade: time([[0, 1, 'hold'], [GONE, 0, 'hold'], [IN, 1, 'hold'], [N, 1]]) }, swell(pulled(f.window('bitten', left, body), CUTS.map((c) => face(c)))))))
// what the kit does not write: the colours that change, and a lighter file
const file = new URL('../raw/croissant.svg', import.meta.url); let svg = readFileSync(file, 'utf8')
const css = sheets.join('\n')
svg = svg.replace('\n</style>', () => '\n' + css + '\n</style>'); writeFileSync(file, svg); console.log((svg.length / 1000).toFixed(1), 'thousand bytes of 45')
export { parts, put, mids, text }
