import { food } from '../tools/stage.mjs'
import { cubic } from '../tools/cubic.mjs'
const f = food('bed', { seconds: 2.7, story: 'The bed is made: the hem by the pillow dips and is whipped up, the blanket fills with air like a sail while the foot of the bed holds it, the hem comes down against the pillow first, and the air runs out in one wave at the foot, so that it lies smooth.' })

const soft = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u) }, mix = (a, b, u) => a + (b - a) * u, clamp = (x) => Math.min(1, Math.max(0, x))
// a value through time, soft from key to key, never beyond a key
const track = (...k) => (t) => { let i = 0; while (i < k.length - 2 && t > k[i + 1][0]) i++; const sl = (j) => (j < 0 || j > k.length - 2 ? 0 : (k[j + 1][1] - k[j][1]) / (k[j + 1][0] - k[j][0])), m = (j) => { const a = sl(j - 1), b = sl(j); return a * b <= 0 ? 0 : 2 * a * b / (a + b) }, h = k[i + 1][0] - k[i][0], u = clamp((t - k[i][0]) / h); return k[i][1] * (1 + 2 * u) * (1 - u) ** 2 + h * m(i) * u * (1 - u) ** 2 + k[i + 1][1] * u * u * (3 - 2 * u) + h * m(i + 1) * u * u * (u - 1) }

// the blanket is a strip of cloth: its far edge runs from the hem by the pillow to the foot, its near edge hangs beside it
const N = 48, lie = (pts) => { const at = [0]; for (let i = 1; i < pts.length; i++) at.push(at[i-1] + Math.hypot(pts[i][0] - pts[i-1][0], pts[i][1] - pts[i-1][1])); const L = at.at(-1), out = []; for (let n = 0, i = 1; n <= N; n++) { const q = L * n / N; while (i < at.length - 1 && at[i] < q) i++; const u = (q - at[i-1]) / (at[i] - at[i-1] || 1); out.push([0, 1].map((k) => mix(pts[i-1][k], pts[i][k], u))) } out.long = L; return out }
const curve = (p) => { const out = [], n = p.length, d = (i) => Math.sqrt(Math.hypot(p[i+1][0] - p[i][0], p[i+1][1] - p[i][1])), tan = (i, k) => { if (i === 0) return (p[1][k] - p[0][k]) / d(0) * 1; if (i === n - 1) return (p[i][k] - p[i-1][k]) / d(i - 1); const a = d(i - 1), b = d(i); return (p[i][k] - p[i-1][k]) / a - (p[i+1][k] - p[i-1][k]) / (a + b) + (p[i+1][k] - p[i][k]) / b }; for (let i = 0; i < n - 1; i++) for (let j = 0; j < 24; j++) { const u = j / 24, h = d(i); out.push([0, 1].map((k) => p[i][k] * (1 + 2 * u) * (1 - u) ** 2 + h * tan(i, k) * u * (1 - u) ** 2 + p[i+1][k] * u * u * (3 - 2 * u) + h * tan(i + 1, k) * u * u * (u - 1))) } out.push(p.at(-1)); return out }
const flat = []; for (let i = 0; i <= 60; i++) flat.push([49.8 + 59.75 * i / 60, 84.94]); for (let i = 1; i <= 40; i++) { const u = i / 40, w = 1 - u; flat.push([109.55 * w ** 3 + 3 * 117.63 * u * w * w + 3 * 120.7 * u * u * w + 122.81 * u ** 3, 84.94 * w ** 3 + 3 * 84.94 * u * w * w + 3 * 90.47 * u * u * w + 101.02 * u ** 3]) } flat.push([123, 103.5])
const rest = lie(flat), foot = [123, 103.5], near = rest.map((_, i) => [32 + 89 * i / N, 107.6])
const pose = (...p) => lie(curve([...p, foot]))
const poses = [
  [0, rest], [5, rest],
  [11.5, pose([54.2, 88], [62.5, 82.4], [74, 83.2], [92, 84.9], [109.5, 84.9], [118.6, 91])],
  [17, pose([55.5, 66.5], [63.5, 69], [78, 80], [95, 84.6], [109.5, 85], [118.6, 91])],
  [22, pose([59.5, 41.5], [68.5, 46.5], [82, 62], [97, 76], [110, 83.5], [118.8, 91.5])],
  [27, pose([61, 29.5], [71.5, 32], [86, 45.5], [100, 63], [111.5, 79], [119, 91])],
  [31.5, pose([60, 28.5], [73, 25.5], [88.5, 34.5], [102.5, 51.5], [113.3, 71], [119.6, 88])],
  [36.5, pose([57, 41], [69, 33], [85, 34.5], [100, 48], [112.5, 68], [120.4, 86])],
  [42.5, pose([53, 60], [65, 49], [82, 43], [99, 50.5], [113, 68], [121, 86])],
  [49, pose([50, 78], [62, 66.5], [79, 57], [97, 56.5], [112.3, 68.5], [121.5, 86])],
  [54, pose([49.4, 85], [62, 78.5], [79, 68], [97, 62.5], [112.3, 70], [121.7, 87])],
  [60, pose([49.3, 85], [63, 83.4], [80, 76], [97, 68], [112, 70], [122, 87])],
  [66, pose([49.8, 84.94], [66, 84.6], [84, 82], [99, 76], [112.5, 75], [122.2, 89])],
  [72, pose([49.8, 84.94], [68, 84.9], [88, 84.4], [102, 81.4], [113.5, 80.6], [122.2, 92])],
  [79, pose([49.8, 84.94], [70, 84.94], [90, 84.94], [106, 85.6], [114.5, 86.8], [120.6, 94])],
  [87, rest], [100, rest]]
if (process.env.LONG) for (const [t, p] of poses) console.log(t, (p.long / rest.long).toFixed(2))
// where each point of the cloth is at any moment: one smooth path through the poses
const path = (n, k) => { const q = poses.map(([t, p]) => [t, p[n][k]]), m = q.map((_, i) => { if (i < 2 || i > q.length - 3) return 0; const a = q[i][0] - q[i-1][0], b = q[i+1][0] - q[i][0]; return ((q[i][1] - q[i-1][1]) / a * b + (q[i+1][1] - q[i][1]) / b * a) / (a + b) }); return (t) => { let i = 0; while (i < q.length - 2 && t > q[i+1][0]) i++; const h = q[i+1][0] - q[i][0], u = clamp((t - q[i][0]) / h); return q[i][1] * (1 + 2 * u) * (1 - u) ** 2 + h * m[i] * u * (1 - u) ** 2 + q[i+1][1] * u * u * (3 - 2 * u) + h * m[i+1] * u * u * (u - 1) } }
const paths = rest.map((_, n) => [path(n, 0), path(n, 1)])
const stiff = (s) => .06 + (s - .06 + Math.sqrt((s - .06) ** 2 + .004)) / 2 * (1 - .06) / ((.94 + Math.sqrt(.94 ** 2 + .004)) / 2)
const away = (s, t) => { const q = clamp(stiff(clamp(s))) * N, i = Math.min(N - 1, Math.floor(q)), u = q - i; return [0, 1].map((k) => mix(paths[i][k](t) - rest[i][k], paths[i+1][k](t) - rest[i+1][k], u)) }
// the hem comes down by the pillow first and then on and on towards the foot, with the air still under it
const land = track([0, 0], [48.5, 0], [56, .42], [66, 1.55], [90, 1.55], [90.1, 0], [100, 0])
const LATE = 2.6, billow = track([0, 0], [16, 0], [30, 1], [46, .9], [60, .25], [70, 0], [100, 0])
const folds = (s) => 2.2 * Math.sin(s * 7.5 + 2.2) + 1.5 * Math.sin(s * 14 + .6)
const nearAway = (s, t, held = 1) => { const a = away(s, t), b = away(s, Math.max(0, t - LATE)), g = b[1] - a[1], d = [mix(a[0], b[0], .6), a[1] + (g < 0 ? -5.5 * Math.tanh(-g / 9) : 9 * Math.tanh(g / 12))], hold = 1 - soft(.8, 1, s), tuck = 1 - .9 * held * soft(.5, 1, s), down = 1 - .86 * soft(0, .55, land(t) - s); d[0] *= tuck; d[1] *= tuck * down; d[1] = Math.min(0, d[1] + billow(t) * folds(s) * hold); return d }
// which place of the cloth a point of Google's drawing is
const row = (s) => { const q = clamp(s) * N, i = Math.min(N - 1, Math.floor(q)), u = q - i; return [[mix(rest[i][0], rest[i+1][0], u), mix(rest[i][1], rest[i+1][1], u)], [32 + 89 * clamp(s), 107.6]] }
const where = (x, y) => { const gap = (s) => { const [a, b] = row(s), w = [b[0] - a[0], b[1] - a[1]], v = clamp(((x - a[0]) * w[0] + (y - a[1]) * w[1]) / (w[0] ** 2 + w[1] ** 2)); return [Math.hypot(a[0] + w[0] * v - x, a[1] + w[1] * v - y), v] }; let s = 0; for (let i = 0; i <= 200; i++) if (gap(i / 200)[0] < gap(s)[0]) s = i / 200; for (let d = 1 / 200; d > 1e-7; d *= .7) for (const q of [s - d, s + d]) if (q >= 0 && q <= 1 && gap(q)[0] < gap(s)[0]) s = q; return [s, gap(s)[1]] }
// the shade turns round the corner at the foot; when the cloth is pulled up there, the corner is gone and the shade runs straight into the foot
const pulled = track([0, 0], [13, 0], [25, 1], [58, 1], [77, 0], [100, 0])
const known = new Map(), cloth = (t, shade) => (x, y) => { const id = x + ' ' + y; if (!known.has(id)) known.set(id, where(x, y)); const [s, was] = known.get(id), v = shade && s > .55 && y < 103.4 ? mix(was, .38, pulled(t) * soft(.55, .7, s)) : was, base = (q) => { const [m, n] = row(s); return [mix(m[0], n[0], q), mix(m[1], n[1], q)] }, more = v === was ? [0, 0] : [0, 1].map((k) => base(v)[k] - base(was)[k]), a = away(s, t), b = nearAway(s, t, v === was ? 1 : 1 - pulled(t)); return [x + more[0] + mix(a[0], b[0], v), y + more[1] + mix(a[1], b[1], v)] }

const split = (d, counts) => d.map((p) => { const v = [p.v[0], p.v[1]]; let a = [p.v[0], p.v[1]]; for (let i = 2, n = 0; i < p.v.length; i += 6, n++) { let c = [a, [p.v[i], p.v[i+1]], [p.v[i+2], p.v[i+3]], [p.v[i+4], p.v[i+5]]]; const M = counts[n] ?? 1, mid = (m, o, u) => [mix(m[0], o[0], u), mix(m[1], o[1], u)]; for (let q = M; q > 0; q--) { const u = 1 / q, ab = mid(c[0], c[1], u), bc = mid(c[1], c[2], u), cd = mid(c[2], c[3], u), abc = mid(ab, bc, u), bcd = mid(bc, cd, u), m = mid(abc, bcd, u); v.push(...ab, ...abc, ...m); c = [m, bcd, cd, c[3]] } a = [p.v[i+4], p.v[i+5]] } return { ...p, v } })
const carry = (parts, F) => parts.map((p) => { const v = [], r = (z) => Math.round(z * 10) / 10, put = (n, h) => { const [x, y] = [p.v[n], p.v[n+1]], o = F(x, y); if (h === undefined) return v.push(r(o[0]), r(o[1])); const e = .15, q = F(x + (p.v[h] - x) * e, y + (p.v[h+1] - y) * e); v.push(r(o[0] + (q[0] - o[0]) / e), r(o[1] + (q[1] - o[1]) / e)) }; put(0); for (let i = 2; i < p.v.length; i += 6) { put(i - 2, i); put(i + 4, i + 2); put(i + 4) } return { ...p, v } })
const moments = [8.5, 12, 14.7, 17.2, 19.7, 22, 24.5, 27.5, 31, 34.5, 38, 41.5, 45, 48, 51, 54, 57, 60, 63.5, 68, 73, 79]
const draw = (d, F, hint, fill, when = moments, a = 5, b = 87) => f.outline(d, { hint, fill, shape: [[0, null, 'even'], [a, null, 'even'], ...when.map((t) => { const flat = carry(d, F(t)).flatMap((p) => p.v); let i = 0; return [t, () => { const q = [flat[i], flat[i+1]]; i = (i + 2) % flat.length; return q }, 'even'] }), [b, null, 'even'], [100, null]] })
const sheet = (i, counts, hint) => draw(split(f.parts[i].d, counts), cloth, hint, f.parts[i].fill)

// the light side ends behind the dark one, so that only one hem is seen
const light = cubic('M53.72 84.94L109.55 84.94C117.63 84.94 120.7 90.47 122.81 101.02C123.3 104.3 123.6 107.59 120.42 107.59L117 100.5L41.5 100.5C41.5 92 45.5 86.6 53.72 84.94Z')
// the inside of the far half: behind the near one until the air opens the blanket by the pillow
const inside = split(cubic('M34 104.5L88 104.5L88 106.5L42 106.5C38 106.5 35.5 106 34 104.5Z'), [3, 1, 4, 1])
const open = track([0, 0], [15, 0], [27, 8], [38, 9.5], [47, 5.5], [52, 0], [100, 0])
const under = (t) => (x, y) => { const s = clamp((x - 33) / 88), a = nearAway(s, t), h = soft(-.03, .12, s) * (1 - soft(.15, .72, s)), low = y > 105 ? 1 : 0; return [x + a[0] + low * h * open(t) * .3, y + a[1] + low * h * open(t)] }

// Google's pillow ends unfinished under the blanket; here it is drawn to the end, its far corner like the near one
const down7 = cubic('M13.95 87.99C13.95 87.99 17.5 81.42 27.06 81.42C36.62 81.42 41.3 87.4 42.3 88.4C42.6 92 41 93.95 37.4 93.95L27.33 93.95C15.97 93.95 13.95 87.99 13.95 87.99Z'), down8 = cubic('M13.95 87.99C14.75 89.91 17.76 93.95 27.33 93.95L37.4 93.95C41 93.95 42.6 92 42.3 88.4C40 88.2 35.44 89.89 27.07 90.13C21.38 90.29 16.46 89.37 13.95 87.99Z')
const shove = track([0, 0], [50, 0], [55, 1], [60, -.45], [68, 0], [100, 0])
const pillow = (t) => { const s = shove(t); return (x, y) => { const u = clamp((x - 13.95) / 28.4), v = Math.max(0, (93.95 - y) / 12.5); return [x - s * 3 * u, y + v * 3 * s * Math.sin(Math.PI * Math.min(1, .15 + u * .8))] } }
const down = (d, i, hint) => draw(d, pillow, hint, f.parts[i].fill, [52.5, 55, 57.5, 60, 63], 50, 68)

f.save(f.range(0, 1), down(f.parts[2].d, 2, 'pillow-behind'), f.part(3), draw(inside, under, 'inside', '#0e5c9c', [17, 19.5, 22, 24.5, 27.5, 31, 34.5, 38, 41.5, 45, 48, 51, 54, 57], 14.5, 57.6), f.range(4, 6), down(down7, 7, 'pillow'), down(down8, 8, 'pillow-shade'), draw(split(light, [6, 3, 1, 1, 3, 1]), cloth, 'blanket', f.parts[9].fill), draw(split(f.parts[10].d, [1, 2, 6, 1, 1, 6]), (t) => cloth(t, true), 'fold', f.parts[10].fill), sheet(11, [1, 1, 1, 1], 'cuff'), sheet(12, [1, 1, 1, 1, 1, 1, 1], 'cuff-side'))
