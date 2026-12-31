import { food, curves } from '../tools/stage.mjs'
import { cubic, text } from '../tools/cubic.mjs'
const N = 96, on = (t) => +((t / N) * 100).toFixed(2) // every moment below is a picture, 30 a second
const f = food('milk', { seconds: N / 30, story: 'The glass is tipped and drunk in three gulps, comes back down with a white film that slides off its wall, and one thick stream pours it full again.' })
Object.assign(curves, { drop: 'cubic-bezier(0.333, 0, 0.667, 0.333)' })
const r1 = (z) => Math.round(z * 10) / 10, { sin, cos, PI, sqrt, max, min, hypot, abs } = Math, mix = (a, b, u) => a + (b - a) * u, clamp = (x, a = 0, b = 1) => min(b, max(a, x))
const ease = { even: (x) => x, glide: (x) => x * x * (3 - 2 * x), rise: (x) => 1 - (1 - x) ** 2, fall: (x) => x ** 2 }
const track = (l) => (t) => { if (t <= l[0][0]) return l[0][1]; let i = 1; while (i < l.length - 1 && t > l[i][0]) i++; const [a, v, e] = l[i - 1], [b, w] = l[i]; return mix(v, w, ease[e ?? 'glide'](clamp((t - a) / (b - a)))) }
const cycle = (v) => { let i = -2; return () => { i = (i + 2) % v.length; return [v[i], v[i + 1]] } }
// an outline that goes through drawings of itself: [picture, numbers, curve]
const poses = (list, opts) => f.outline([{ v: list[0][1].map(r1), closed: true }], { ...opts, shape: list.map(([t, v, c = 'even']) => [on(t), cycle(v.map(r1)), c]) })
const only = (hint, spans, ...kids) => f.group(hint, { fade: [[0, spans[0][0] === 0 ? 1 : 0, 'hold'], ...spans.flatMap(([a, b]) => [...(a ? [[on(a), 1, 'hold']] : []), ...(b < N ? [[on(b), 0, 'hold']] : [])]), [100, spans.at(-1)[1] === N ? 1 : 0]] }, ...kids)

// ---- the glass as a body: a cone with a floor, seen from a little above. x to the right, d towards us, z up along the glass
const CX = 64.2, FLOOR = 104.4, RIM = 19.4, K = .37, KC = sqrt(1 - K * K), H = (FLOOR - RIM) / KC, R0 = 23.5, R1 = 31.9, M = (R1 - R0) / H
const seen = (x, d, z) => [CX + x, FLOOR - z * KC + d * K], wall = (a, z) => { const r = R0 + M * z; return seen(r * cos(a), r * sin(a), z) }
// what is up for the milk when the glass is tipped to the left by `tip` degrees
const upward = (tip) => { const a = tip * PI / 180; return [KC * sin(a), K * KC * (1 - cos(a)), KC * KC * cos(a) + K * K] }
const held = ([x, d, z], L) => { let v = 0; const g = hypot(x, d) || 1e-9, n = 60; for (let i = 0; i < n; i++) { const h = (i + .5) / n * H, r = R0 + M * h, q = clamp((L - z * h) / g / r, -1, 1); v += r * r * (PI - Math.acos(q) + q * sqrt(1 - q * q)) } return v / n }
const level = (g, V) => { let a = -90, b = 160; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; held(g, m) < V ? (a = m) : (b = m) } return (a + b) / 2 }
const lineAt = ([x, d, z], L, a) => { const A = x * cos(a) + d * sin(a); return (L - R0 * A) / (M * A + z) }
const lip = (g) => { let L = 1e9; for (let i = 0; i < 90; i++) { const a = i / 90 * 2 * PI; L = min(L, (g[0] * cos(a) + g[1] * sin(a)) * R1 + g[2] * H) } return L }
// what is seen of the milk: its surface, and its whole body, both without a dent, so that each can be told by the points that lie furthest out in every direction
const surface = (g, L) => { const top = [], foot = [], n = 240; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, h = lineAt(g, L, a); if (h >= 0 && h <= H) top.push(wall(a, h)); if (h > 0) foot.push(wall(a, 0)) } for (const [r, z] of [[R0, 0], [R1, H]]) { const G = hypot(g[0], g[1]); if (G < 1e-6) continue; const q = (L - g[2] * z) / G; if (abs(q) >= r) continue; const nx = g[0] / G, nd = g[1] / G, h = sqrt(r * r - q * q); for (let i = 0; i <= 16; i++) { const e = i / 8 - 1, c = h * e, d = q + (sqrt(max(0, r * r - c * c)) - q) * (z ? 0 : .45), p = seen(nx * d - nd * c, nd * d + nx * c, z); top.push(p); if (!z) foot.push(p) } } return { top, body: [...top, ...foot] } }
const furthest = (pts, dirs) => { const p = dirs.map((w) => pts.reduce((b, q) => (q[0] * cos(w) + q[1] * sin(w) > b[0] * cos(w) + b[1] * sin(w) + 1e-7 ? q : b))), out = [...p[0]]; p.forEach((a, i) => { const j = (i + 1) % p.length, b = p[j], u = dirs[i] + PI / 2, w = dirs[j] + PI / 2, D = cos(u) * sin(w) - sin(u) * cos(w), s = ((b[0] - a[0]) * sin(w) - (b[1] - a[1]) * cos(w)) / D, q = [a[0] + cos(u) * s, a[1] + sin(u) * s], k = .63; out.push(mix(a[0], q[0], k), mix(a[1], q[1], k), mix(b[0], q[0], k), mix(b[1], q[1], k), ...b) }); return out }
const deg = (l) => l.map((x) => x * PI / 180), TOPS = deg([0, 45, 90, 135, 180, 225, 270, 315]), BODY = deg([4, 45, 90, 135, 176, 184, 225, 270, 315, 356])

// ---- the act, picture by picture
const tip = track([[0, 0], [3, 0], [8, -6], [17, 57, 'even'], [18, 59, 'rise'], [21, 65], [24, 62], [27, 75], [31, 70], [35, 82.5, 'rise'], [36, 83], [38, 81], [47, -5, 'glide'], [50, 2.6], [53, -1.2], [55, 0], [N, 0]])
const g0 = upward(0), FULL = held(g0, (FLOOR - 54.6) / KC * g0[2])
const pour = track([[0, 0], [60, 0], [63, .05, 'even'], [77, .955, 'rise'], [80, 1]])
const push = track([[0, 0], [61, 0], [64, 5], [68, -6], [73, 5], [77, -6], [81, 7], [85, -5], [89, 3], [93, -1.2], [95.5, 0], [N, 0]])
// the milk hangs behind the glass like a pendulum: it comes late, swings over and calms down
const STEPS = 20, lean = [], amount = []; { let s = 0, v = 0, V = FULL, low = null; for (let i = 0; i <= N * STEPS; i++) { const t = i / STEPS, e = .5, acc = (tip(t + e) - 2 * tip(t) + tip(t - e)) / e / e; v += (-.2 * s - .24 * v - .55 * clamp(acc, -9, 9)) / STEPS; s += v / STEPS; const swing = clamp(s, -14, 14) * (t < 56 ? 1 : max(0, 1 - (t - 56) / 6)); if (i % STEPS === 0) { const g = upward(tip(t) + swing + push(t)); if (t < 40) V = max(.09 * FULL, min(V, held(g, lip(g)))); if (t === 40) low = V; lean[t] = tip(t) + swing + push(t); amount[t] = t < 40 ? V : mix(low, FULL, pour(t)) } } }
const at = (list, t) => mix(list[Math.floor(t)], list[Math.ceil(t)], t % 1)
const milkAt = (t) => { const g = upward(at(lean, t)), L = level(g, at(amount, t)); return { g, L, ...surface(g, L) } }, milk = lean.map((a, t) => { const g = upward(a), L = level(g, amount[t]); return { g, L, ...surface(g, L) } })
// at rest it is Google's own outline, to the point
const curve = (d) => cubic(d).flatMap(({ v }) => { const out = []; for (let i = 0; i + 7 < v.length; i += 6) for (let k = 0; k < 40; k++) { const u = k / 40, w = 1 - u; out.push([0, 1].map((j) => w ** 3 * v[i + j] + 3 * u * w * w * v[i + 2 + j] + 3 * u * u * w * v[i + 4 + j] + u ** 3 * v[i + 6 + j])) } return out })
const light = curve(text(f.parts[3].d)).filter((p) => p[1] < 58), front = curve(text(f.parts[4].d)), straight = (a, b) => [...[1 / 3, 2 / 3].flatMap((u) => [mix(a[0], b[0], u), mix(a[1], b[1], u)]), ...b]
const googleTop = (() => { const v = furthest(light, TOPS), A = [35.92, 56.15], B = [92.46, 56.61], left = v.slice(24, 26); return [...v.slice(0, 2), ...straight(v, B), 92.46, 56.61, 85.69, 65.42, 64.15, 65.01, 42.61, 64.6, ...A, ...A, ...straight(A, left), ...v.slice(26)] })()
const home = track([[0, 1], [3, 1], [12, 0], [82, 0], [93, 1], [N, 1]])
const drawn = (pts, rest, dirs) => { const mine = furthest(pts(0), dirs), off = rest.map((x, i) => x - mine[i]); return (t) => furthest(pts(t), dirs).map((x, i) => x + off[i] * home(t)) }
const top = drawn((t) => milkAt(t).top, googleTop, TOPS), body = drawn((t) => milkAt(t).body, furthest([...light, ...front], BODY), BODY)
const moments = [0, 3, 6, 8, 10, 12, 14, 16, 18, 21, 24, 27, 31, 33, 35, 38, 40, 42, 44, 46, 48, 50, 53, 55, 58, 61, 63.5, 66, 69, 72, 75, 77.5, 80, 82.5, 85, 87, 89.5, 92.5, N]
const bodies = moments.map((t) => [t, body(t)]), tops = moments.map((t) => [t, top(t)])

// ---- the glass turns in the hand and stays inside its square; it comes down on its foot
const place = (t) => { const a = -tip(t) * PI / 180, far = (y, rx, ry) => { const c = [-(y - 64) * sin(a), (y - 64) * cos(a)]; return { x: c[0], y: c[1], w: hypot(rx * cos(a), ry * sin(a)), h: hypot(rx * sin(a), ry * cos(a)) } }, u = far(19.2, 36.1, 15.1), l = far(110, 29.4, 14.4), x0 = min(u.x - u.w, l.x - l.w), x1 = max(u.x + u.w, l.x + l.w), y0 = min(u.y - u.h, l.y - l.h), y1 = max(u.y + u.h, l.y + l.h); return { a: -tip(t), x: -(x0 + x1) / 2 + .1, y: -(y0 + y1) / 2 + .25 } }
const zero = place(0), hold = { pivot: [64, 64], move: moments.map((t) => { const p = place(t); return [on(t), p.x - zero.x, p.y - zero.y, 'even'] }), turn: moments.map((t) => [on(t), place(t).a, 'even']) }

const LIGHT = '#fcf9e9', SHADE = '#f0e7ba', GREY = '#c0c0c0'

// ---- the empty glass, which Google's milk hides: the light inside goes down to the floor, and the floor lies in its own shade
const room = f.outline('M31.49 23.33C32 32 33 43 34.2 53.3C35 70 37.6 99 39.2 105.6C41 109 50 115.9 64 115.9C78 115.9 87.300 109.3 88.8 106.4C90.500 100 93 70 94.5 54.2L96.92 23.7L78.41 31.67L47.17 30.44Z', { fill: '#ffffff', opacity: .5, hint: 'inside' })
const floor = f.outline(f.oval(CX, FLOOR + .2, 24.6, 10), { fill: '#a8a8a8', opacity: .4, hint: 'floor' })
const cup = f.outline('M32 10L40.3 99C41.5 104 50 108 64 108C78 108 86.5 104 87.7 99L97 10Z', { fill: '#ffffff', hint: 'cup' })

// an open line through points, soft
const soft = (p) => { const v = [...p[0]]; for (let i = 0; i < p.length - 1; i++) { const a = p[max(0, i - 1)], b = p[i], c = p[i + 1], d = p[min(p.length - 1, i + 2)], l = hypot(c[0] - b[0], c[1] - b[1]) * .4, k = (e, g) => min(1 / 6, l / (hypot(g[0] - e[0], g[1] - e[1]) || 1)), m = k(a, c), n = k(b, d); v.push(b[0] + (c[0] - a[0]) * m, b[1] + (c[1] - a[1]) * m, c[0] - (d[0] - b[0]) * n, c[1] - (d[1] - b[1]) * n, ...c) } return v }
const line = (v, ...pts) => { for (const [x, y] of pts) { const a = v.at(-2), b = v.at(-1); v.push(mix(a, x, 1 / 3), mix(b, y, 1 / 3), mix(a, x, 2 / 3), mix(b, y, 2 / 3), x, y) } return v }

// ---- the white film: what the milk has wetted stays white and runs down, here faster, there slower
const AT = [180, 166, 152, 138, 124, 111, 98, 88, 79], RUN = [.115, .098, .08, .064, .046, .037, .031, .027, .036], FILM = [37, 67]
const within = ([x, y], v) => { for (let i = 0; i < v.length; i++) { const [a, b] = v[i], [c, d] = v[(i + 1) % v.length]; if ((c - a) * (y - b) - (d - b) * (x - a) < 0) return false } return true }
const cover = (() => { const v = body(FILM[0]), p = []; for (let i = 0; i + 7 < v.length; i += 6) for (let k = 0; k < 8; k++) { const u = k / 8, w = 1 - u, q = [0, 1].map((j) => w ** 3 * v[i + j] + 3 * u * w * w * v[i + 2 + j] + 3 * u * u * w * v[i + 4 + j] + u ** 3 * v[i + 6 + j]); if (!p.length || hypot(q[0] - p.at(-1)[0], q[1] - p.at(-1)[1]) > .3) p.push(q) } return p })()
const wet = []; for (let t = FILM[0]; t <= FILM[1]; t++) wet[t] = AT.map((a, i) => { a *= PI / 180; if (t === FILM[0]) { let z = H; while (z > 0 && !within(wall(a, z), cover)) z -= .25; return max(0, z - (i > 7 ? 16 : i > 6 ? 6 : 1)) } return max(clamp(lineAt(milk[t].g, milk[t].L, a), 0, H), wet[t - 1][i] - RUN[i] * H * clamp((t - 41) / 8)) })
const film = (t) => line(soft(AT.map((a, i) => wall(a * PI / 180, max(0, wet[t][i])))), wall(98 * PI / 180, -14), wall(PI, -20), wall(PI, max(0, wet[t][0])))
const filmAt = [37, 40, 42, 44, 46, 48, 50, 53, 56, 59, 63, 67], films = [...filmAt.map((t) => [t, film(t)])]
const filmed = only('film', [[37, 67]], f.window('cup', cup, poses([[0, films[0][1], 'hold'], ...films, [N, films[0][1]]].map((k, i, l) => (i === l.length - 2 ? [k[0], k[1], 'hold'] : k)), { fill: LIGHT, hint: 'film' })))

// ---- the stream: one thick rope of milk, thicker here and thinner there, and what is thick falls with it
const SX = 66, POUR = [56, 78], tipY = track([[56, -8], [57, 14, 'even'], [58, 46, 'even'], [59, 88, 'even'], [60, 104]]), tailY = track([[73, -12], [74, -2, 'even'], [75, 16, 'even'], [76, 40, 'even'], [77, 60]])
const spot = (t) => { const p = milkAt(t).top, y = p.map((q) => q[1]); return (min(...y) + max(...y)) / 2 }
const rope = (t, side) => { const y0 = t < 73 ? -12 : tailY(t), y1 = min(tipY(t), spot(t) + 1), open = t >= 73, landed = tipY(t) >= spot(t), n = 3, L = [], R = [], calm = clamp((y1 - y0) / 45)
  for (let i = 0; i <= n; i++) { const u = i / n, y = mix(y0, y1, u), k = (y - (t - 56) * 24) / 34, w = (landed ? mix(6.2, 4.6, clamp(y / 90)) : mix(6.2, 7, u)) + calm * (1.1 * sin(k) + .6 * sin(k * 2.3 + 1)), c = SX + calm * 1.1 * sin(y / 30 - t * .5) * clamp(y / 40), end = (landed ? 1 + .5 * mix(.2, 1, calm) * clamp((u - .8) / .2) : i === n ? .7 : 1) * (open ? (i === 0 ? .4 : i === 1 ? .8 : 1) : 1); L.push([c - w * end, y]); R.push([c + w * end * (1), y]) }
  const w = (R[n][0] - L[n][0]) / 2, c = (R[n][0] + L[n][0]) / 2, h = landed ? 2.7 : 5, foot = [[c - w * .72, y1 + h * .68], [c, y1 + h], [c + w * .72, y1 + h * .68]], brim = [c - w * .5, y1 + h * .55]
  const cap = [mix(L[0][0], R[0][0], side ? .72 : .55), y0 - 1.6], pts = side ? [...R.slice(0, n).map((p, i) => [mix(p[0], L[i][0], .3 + calm * .06 * sin(i * 2 + t)), p[1]]), [c + w * .3, y1 - (landed ? .6 : 1)], ...(landed ? [brim] : []), foot[1], foot[2], ...R.slice().reverse(), cap] : [...L, ...foot, ...R.slice().reverse().map(([x, y]) => [x - .4, y]), cap]
  if (side && !landed) pts.splice(n + 1, 0, [c + w * .1, y1 + h * .6])
  return soft([...pts, pts[0]]) }
const ropeAt = [56, 57, 58, 59, 60, 63, 66, 69.5, 73, 74, 75, 76, 77], ropes = (side) => { const l = ropeAt.map((t) => [t, rope(t, side)]); return [[0, l[0][1], 'hold'], ...l.slice(0, -1), [77, l.at(-1)[1], 'hold'], [N, l[0][1]]] }
const stream = only('stream', [[56, 77]], poses(ropes(0), { fill: LIGHT, hint: 'stream' }), poses(ropes(1), { fill: SHADE, hint: 'stream' }))
const near = f.outline('M-20 19.6L150 19.6L150 60L-20 60Z', { fill: '#ffffff', hint: 'near' })
f.save(f.group('glass', hold, f.part(1).replace(/^/, room), floor, poses(bodies, { stroke: GREY, width: 4.4, hint: 'edge' }), filmed, poses(bodies, { fill: SHADE, hint: 'milk' }), poses(tops, { fill: LIGHT, hint: 'top' }), poses(tops, { stroke: LIGHT, width: .3, hint: 'top' }), f.part([9, 10]), stream, f.range(5, 8), f.window('near', near, f.part([9, 10]))))
