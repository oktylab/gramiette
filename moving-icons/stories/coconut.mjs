// The half coconut is a solid here: a round mouth with a deep egg-shaped husk behind it. Google's outlines are laid onto it once, then it is
// turned in space and every moment is drawn from there, so that each view in between is a true one and the rest is Google's own.
// Screen: x right, y down, z towards the eye. A place on the solid is known by its own axes: E1 and E2 across the mouth, N out of it.
// Everything but the hairs is drawn in a frame that turns with the mouth (x along the mouth, y the way it looks), so rim, husk and marks can not come apart.
import { readFileSync, writeFileSync } from 'node:fs'; import { food, curves } from '../tools/stage.mjs'; import { bend, cubic } from '../tools/cubic.mjs'
const f = food('coconut', { seconds: 3, story: 'The half coconut tips over onto its mouth, claps on the ground like a hoof, clip, clop, each time gaping wider, and the last and hardest clap throws it right over, back onto its round bottom.' })
const { cos, sin, hypot, atan2, acos, min, max, abs, PI, round } = Math, RAD = PI / 180, E = 'even'
const dot = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2], cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]], times = (a, k) => a.map((x) => x * k), add = (...v) => v[0].map((_, i) => v.reduce((s, a) => s + a[i], 0)), unit = (a) => times(a, 1 / hypot(...a))
const spin = (a, g) => (p) => add(times(p, cos(g)), times(cross(a, p), sin(g)), times(a, dot(a, p) * (1 - cos(g)))) // turned about the axis a
const smooth = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x) }, mix = (a, b, w) => a.map((x, i) => x + (b[i] - x) * w), tenth = (v) => round(v * 10) / 10, cent = (v) => round(v * 100) / 100
const pairs = (v) => Array.from({ length: v.length / 2 }, (_, i) => [v[2*i], v[2*i+1]]), by = (a, b, n) => Array.from({ length: n }, (_, i) => a + (b - a) * (i + 1) / n)
// ---- the solid, as it lies in Google's drawing
const C = [64.02, 58.78], S = 56, NZ = .731, SI = Math.sqrt(1 - NZ * NZ), LEAN = -31.1 * RAD, DEEP = 72, SKIN = .995, LIP = 5, FULL = 2.35, BRIM = 56
const E1 = [-cos(LEAN), -sin(LEAN), 0], M = [-E1[1], E1[0], 0], N = [M[0]*SI, M[1]*SI, NZ], E2 = [M[0]*NZ, M[1]*NZ, -SI]
const UP = [0, -cos(22*RAD), sin(22*RAD)], DOWN = times(UP, -1), ROLL = unit(cross(N, DOWN))
const flat = (x, y) => { const d = [x - C[0], y - C[1], 0]; return [dot(d, E1), dot(d, M) / NZ].map(tenth) } // a place on the drawing -> on the round mouth
// the husk, fuller than an egg. From the way it faces (in E1, E2, N) to the place, and from u, v, seen straight from the pole, to the way it faces there
const on = ([u, v, w]) => { const r = hypot(u, v) || 1e-9, a = (r * S * SKIN) ** (1 / (FULL - 1)), b = (max(0, -w) * DEEP) ** (1 / (FULL - 1)), l = (a ** FULL + b ** FULL) ** (-1 / FULL); return [u / r * a * l * S * SKIN, v / r * a * l * S * SKIN, -b * l * DEEP] }
const faces = (u, v) => { const h = hypot(u, v) || 1e-9, r = h / (S * SKIN), d = max(1e-4, 1 - r ** FULL) ** (1 / FULL); return unit([u / h * r ** (FULL - 1) / (S * SKIN), v / h * r ** (FULL - 1) / (S * SKIN), -(d ** (FULL - 1)) / DEEP]) }
const solid = ([u, v, w]) => add(times(E1, u), times(E2, v), times(N, w))
let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) - .5
const skin = (g, r, swell) => { const c = min(.999, r) * S * SKIN, p = on(faces(c * cos(g), c * sin(g))); return solid([p[0] * swell, p[1] * swell, min(-LIP * .55, p[2] * swell)]) }
const skinAt = (g, r) => { const c = min(.999, r) * S * SKIN, p = on(faces(c * cos(g), c * sin(g))); return solid([p[0], p[1], min(-LIP * .55, p[2])]) }
const corners = [[1, 36], [.93, 11], [.76, 11], [.52, 8], [.26, 5]].flatMap(([r, n], j) => Array.from({ length: n }, (_, i) => skin((i + rnd() * (j ? .6 : 0) + j * .4) / n * 2 * PI, r + (j ? rnd() * .05 : 0), 1 + (j ? .008 + rnd() * .03 : 0)))).concat([skin(0, 0, .99)])
const mouth = Array.from({ length: 24 }, (_, i) => add(times(E1, S * cos(i * PI / 12)), times(E2, S * sin(i * PI / 12))))
// ---- its movement
const glide = (x) => { let a = 0, b = 1; for (let i = 0; i < 30; i++) { const t = (a + b) / 2; if (3*.4*t*(1-t)**2 + 3*.5*t*t*(1-t) + t**3 < x) a = t; else b = t } return 3*a*a*(1-a) + a**3 }
const how = { io: glide, in: (x) => x ** 1.75, up: (x) => 1 - (1 - x) ** 2, down: (x) => x * x, even: (x) => x }
const track = (keys, t) => { if (t <= keys[0][0]) return keys[0][1]; if (t >= keys.at(-1)[0]) return keys.at(-1)[1]; let i = 1; while (keys[i][0] < t) i++; const [a, v] = keys[i-1], [b, w, e = 'io'] = keys[i], x = (t - a) / (b - a); return v + (w - v) * (typeof e === 'string' ? how[e] : e)(x) }
const FACE = 180 - acos(dot(N, UP)) / RAD // degrees until the mouth lies on the ground
// it tips onto its mouth, the right side bounces up a little, then the left side far higher; that one falls hardest, and on it goes: the right side flies up and over
const LEANT = 12, CLIP = 26, CLOP = 34, OVER = 48, LAND = 63, G1 = [30, 37], G2 = [41.4, 58], RIGHTWARD = 50, ENTER = 1.75, LEAVE = .62
const SWAY = [[70, 15, 'up'], [79, -8], [88, 3], [96, 0]]
const TURNS = [[0, 0], [LEANT, -17], [CLIP, FACE, 'in']], SMALL = [[CLIP, 0], [G1[0], G1[1], 'up'], [CLOP, 0, 'down']], WIDE = [[CLOP, 0], [G2[0], G2[1], 'up'], [OVER, 0, 'down']]
const NEAR = [0, sin(22*RAD), cos(22*RAD)], RIGHT = add([cos(56*RAD), 0, 0], times(NEAR, sin(56*RAD))), LEFT = unit(add(N, times(UP, -dot(N, UP)))), AXIS1 = unit(cross(DOWN, RIGHT)), AXIS2 = unit(cross(DOWN, LEFT))
// the throw: the mouth looks down, then to the right and a little to us, then up and home, all in one round turn about one axis; meanwhile it spins a little about itself, so that it comes home as it was
const SIDE = add([cos(RIGHTWARD*RAD), 0, 0], times(NEAR, sin(RIGHTWARD*RAD))), A = unit(cross(add(SIDE, times(DOWN, -1)), add(N, times(SIDE, -1)))), flatOn = spin(ROLL, FACE * RAD)
const about = (p) => add(p, times(A, -dot(p, A))), THROW = ((g) => (g < 0 ? g + 2 * PI : g))(atan2(dot(A, cross(about(DOWN), about(N))), dot(about(DOWN), about(N))))
const HOME = ((p) => atan2(dot(N, cross(p, E1)), dot(p, E1)))(spin(A, THROW)(flatOn(E1)))
const FLY = (x) => ENTER * (x**3 - 2*x*x + x) + x*x * (3 - 2*x) + LEAVE * (x**3 - x*x)
const poses = (t) => {
  if (t <= CLIP) return spin(ROLL, track(TURNS, t) * RAD)
  if (t <= CLOP) return ((b) => (p) => b(flatOn(p)))(spin(AXIS1, track(SMALL, t) * RAD))
  if (t <= OVER) return ((b) => (p) => b(flatOn(p)))(spin(AXIS2, track(WIDE, t) * RAD))
  if (t < LAND) { const x = FLY((t - OVER) / (LAND - OVER)), a = spin(A, THROW * x), b = spin(a(DOWN), HOME * smooth(0, 1, (t - OVER) / (LAND - OVER))); return (p) => b(a(flatOn(p))) }
  return spin(ROLL, track([[LAND, 0], ...SWAY], t) * RAD) }
const footOf = (R) => max(...corners.map((p) => R(p)[1]), ...mouth.map((p) => R(p)[1])), GROUND = C[1] + footOf((p) => p), HEAVY = 30, HOP = 3
const WAY = [[0, 0], [LEANT, 1.5], [CLIP, -10.5], [CLOP, -10.5], [OVER, -10.5], [59, -12.5], [65, 0], [71, -1], [79, .8], [96, 0]]
const at = (t) => { const R = poses(t), n = R(N), g = t > CLIP && t < CLOP ? track(SMALL, t) * RAD : 0, h = t > CLOP && t < OVER ? track(WIDE, t) * RAD : 0
  // what is heavy goes the straight way; while it rocks, the edge it stands on stays where it is
  let x = g || h ? C[0] - S * (RIGHT[0] * (1 - cos(g)) + LEFT[0] * (1 - cos(h))) : C[0] - N[0] * HEAVY + track(WAY, t) + n[0] * HEAVY
  const side = [...corners, ...mouth].map((p) => R(p)[0]), u = min(1, max(0, (t - OVER) / (LAND - 2 - OVER))); if (t > LEANT && t < 70) x += max(0, 5 - x - min(...side)) - max(0, x + max(...side) - 123)
  return { t, R, n, x, y: GROUND - footOf(R) - HOP * 4 * u * (1 - u) } }
// ---- the moments that are looked at. Of these only as many are written down as are needed: `fit` finds the fewest moments, and between two of them the one curve of time, that keep every value within `much`; what is `loose` is out of sight at that moment and may be anywhere, but no larger than a point
const T = [...Array.from({ length: 141 }, (_, i) => i / 2), 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 82, 84, 86, 88, 90, 92, 94, 96, 100]
const fit = (list, { much = 1, key = 60, slack = (i) => (list[i][0] < 13 || list[i][0] > 66 ? .75 : 1), loose = () => false } = {}) => { const L = list.length, best = [{ cost: 0 }]
  const span = (a, b) => { const A = list[a][1], B = list[b][1], D = B.map((x, n) => x - A[n]), dd = D.reduce((s, x) => s + x * x, 0), ts = [], off = (y) => { let w = 0; for (const [i, x] of ts) { const v = y ? 3*y[0]*x*(1-x)**2 + 3*y[1]*x*x*(1-x) + x**3 : x; if (loose(i)) for (const k of [0, 1]) { const q = D.map((d, n) => A[n] + d * v).filter((_, n) => n % 2 === k); w = max(w, (max(...q) - min(...q)) / 1.6) } else for (let n = 0; n < D.length; n++) w = max(w, abs(list[i][1][n] - A[n] - D[n] * v) / slack(i)) } return w }
    for (let i = a + 1; i < b; i++) ts.push([i, (list[i][0] - list[a][0]) / (list[b][0] - list[a][0])])
    if (off() <= much) return { cost: key }; if (dd < 1e-6 || b - a > 60) return null
    let aa = 1e-6, ab = 0, bb = 1e-6, ay = 0, by = 0; for (const [i, x] of ts) { const w = D.reduce((s, d, n) => s + d * (list[i][1][n] - A[n]), 0) / dd - x**3, p = 3*x*(1-x)**2, q = 3*x*x*(1-x); aa += p*p; ab += p*q; bb += q*q; ay += p*w; by += q*w }
    const det = aa*bb - ab*ab; if (det < 1e-7) return null; const y = [(ay*bb - by*ab) / det, (by*aa - ay*ab) / det].map((v) => min(2, max(-1, round(v * 10) / 10))); return off(y) <= much ? { cost: key + 48, y } : null }
  for (let b = 1; b < L; b++) { best[b] = { cost: 1e9 }; for (let a = b - 1; a >= 0; a--) { if (best[a].cost >= best[b].cost) continue; const s = span(a, b); if (s && best[a].cost + s.cost < best[b].cost) best[b] = { cost: best[a].cost + s.cost, a, y: s.y } } }
  const out = []; let e = E; for (let b = L - 1; b >= 0; b = best[b].a) { out.unshift([list[b][0], list[b][1], e]); if (!b) break; const { y } = best[b]; e = E; if (y) { e = `q${y}`; curves[e] = `cubic-bezier(0.33, ${y[0]}, 0.67, ${y[1]})` } } return out }
let wasA = null, wasB = null; const near = (v, w) => (w === null ? v : v + 360 * round((w - v) / 360))
const P = T.map((t) => { const p = at(t), { R, n } = p, l = hypot(n[0], n[1]), k = [n[0]/l, n[1]/l], J = [k[1], -k[0], 0], K = [k[0]*n[2], k[1]*n[2], -l], e1 = R(E1), e2 = R(E2); wasA = near(atan2(J[1], J[0]) / RAD, wasA); wasB = near(atan2(dot(e1, K), dot(e1, J)) / RAD, wasB)
  return Object.assign(p, { a: wasA, b: wasB, z: n[2], s: l, k, J, own: [dot(e1, K), dot(e2, K)], in: ([x, y]) => [(x - p.x) * J[0] + (y - p.y) * J[1], (x - p.x) * k[0] + (y - p.y) * k[1]] }) })
const last = P.length - 1, keep = (fn, ...much) => fit(P.map((p, i) => [p.t, fn(p, i).map((x, k) => x / much[k])])).map(([t, v, e]) => [t, ...v.map((x, k) => +(x * much[k]).toFixed(4)), e])
const still = (p, a = 3, b = 34) => 1 - smooth(a, b, acos(min(1, max(-1, (dot(p.R(E1), E1) + dot(p.R(E2), E2) + dot(p.n, N) - 1) / 2))) / RAD) // 1: lies as Google drew it, 0: well turned
const give = (p) => { let k = -2; return () => { k = (k + 2) % p.length; return [p[k], p[k+1]] } }, atRest = (t) => t % 100 === 0
const drawn = (list, more) => { const v = fit(list.map(([t, rings], i) => [t, (i === list.length - 1 ? list[0][1] : rings).flat()]), { much: more.much ?? 1, loose: more.loose, key: list[0][1].flat().length * 3.6 }).map(([t, p, c]) => { const small = more.least && [0, 1].every((k) => { const v = p.filter((_, i) => i % 2 === k); return max(...v) - min(...v) < more.least }); return [t, p.map((x, i) => (atRest(t) ? tenth(x) : round((small ? p[i % 2] : x) * 2) / 2)), c] }); console.log(more.hint, v.length, 'drawings'); return f.outline(list[0][1].map((r) => ({ v: r.map(tenth), closed: true })), { ...more, shape: v.map(([t, p, c]) => [t, give(p), c]) }) }
// ---- the mouth: one round disc, tipped by the turn-size-turn that a tilted disc is
const disc = (...kids) => f.group('tilt', { pivot: [0, 0], size: keep((p, i) => [1, i % last ? cent(p.z) : NZ], 1, .015) }, f.group('round', { pivot: [0, 0], turn: keep((p) => [round(p.b * 2) / 2], 1.2) }, ...kids))
const onDisc = (i, more = {}) => f.outline(bend(f.parts[i].d, flat), { fill: f.parts[i].fill, hint: 'part-' + (i + 1), ...more })
// the near side of its edge has a thickness. It is one ring from end to end, always before the husk: seen edge-on it is all there is of the mouth, the white opens inside it as a thin lens, and when the mouth looks at us it goes in under Google's own dark edge
const LIPS = [[7, .3], [42, 1.3], [84, .4], [133, 1.4], [173, .3]], HEM = [[171, .4], [128, -.7], [78, .5], [34, -.3], [9, .3]]
const loop = (q, k = .16) => { const L = q.length, o = [...q[0]]; q.forEach((v, j) => { const n = q[(j+1) % L], b = q[(j+L-1) % L], c = q[(j+2) % L]; o.push(v[0] + (n[0]-b[0]) * k, v[1] + (n[1]-b[1]) * k, n[0] - (c[0]-v[0]) * k, n[1] - (c[1]-v[1]) * k, ...n) }); return o }
const band = drawn(P.map((p) => { const { z } = p, s = min(1, p.s * 1.02), home = min(1, max(0, (z - .4) / .31)), R = BRIM - 3 * home, arc = (list, l) => list.map(([w, d]) => [R * cos(w * RAD), (l ? -z : abs(z)) * R * sin(w * RAD) + s * (l + d) * (1 - home)]); return [p.t, [loop([...arc(LIPS, 0), ...arc(HEM, -LIP)])]] }), { fill: f.parts[6].fill, hint: 'rim', much: 1.4 })
// the floor of the hollow lies deeper than the mouth, so it slides behind the edge as the bowl tips, and more of the wall shows on the other side
const FLOOR = 6.5, sunk = ({ s, z, own }) => times(own, -FLOOR * min(3.2, s / max(.05, z))), slide = keep((p) => { const a = sunk(p), b = sunk(P[0]), d = [a[0] - b[0], a[1] - b[1]], much = smooth(.6, 4, hypot(...d)); return p.z < .02 ? [0, 0] : [tenth(d[0] * much), tenth(d[1] * much)] }, .8, .8)
const wall = bend(f.parts[11].d, (x, y) => { const q = smooth(-14, 22, (x - 65.16) * M[0] + (y - 59.26) * M[1]) * 4.3; return flat(x + M[0] * q, y + M[1] * q) })
const floor = f.window('hollow', f.outline(wall, { fill: '#ffffff', hint: 'hollow' }), [f.group('floor', { move: slide }, onDisc(11))])
// Google's teeth stand out of the dark edge only while the mouth looks at us; tipped, they melt into the round ring
const toothed = bend(f.parts[6].d, flat), round1 = bend(toothed, (x, y) => { const l = hypot(x, y), k = (BRIM + (l - BRIM) * .12) / l; return [x * k, y * k].map((v) => round(v * 2) / 2) }), melt = give(round1.flatMap((q) => q.v)), whole = (x, y) => [x, y]
const EDGES = []; for (let t = 12, z = at(12).n[2]; t < LAND; t += .05) { const w = at(t).n[2]; if (w > 0 !== z > 0) EDGES.push(tenth(t)); z = w } console.log('edge-on at', EDGES.join(' '))
const open = f.group('open', { fade: [[0, 1, 'hold'], ...EDGES.map((t, i) => [t, i % 2, 'hold']), [100, 1]] }, disc(onDisc(6, { shape: [[0, whole], [15, whole, E], [22.5, melt, E], [54, melt, E], [63, whole], [100, whole]] }), onDisc(7), onDisc(8), onDisc(9), onDisc(10), f.outline(wall, { fill: '#e0e0e0', hint: 'wall' }), floor))
// ---- the husk as seen: always the same number of corners round its edge, in the directions in which Google has them
const convex = (pts) => { pts = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]); const half = (l) => { const h = []; for (const p of l) { while (h.length > 1 && (h.at(-1)[0]-h.at(-2)[0])*(p[1]-h.at(-2)[1]) - (h.at(-1)[1]-h.at(-2)[1])*(p[0]-h.at(-2)[0]) <= 0) h.pop(); h.push(p) } return h.slice(0, -1) }; return [...half(pts), ...half(pts.reverse())] }
const middle = (p) => [0, -p.s * DEEP * .32], M0 = middle(P[0]), angle = (q, m) => atan2(q[1] - m[1], q[0] - m[0]), apart = (a, b) => abs(atan2(sin(a - b), cos(a - b)))
const ring = f.parts[0].d.flatMap(({ v }) => { const o = []; for (let k = 2; k < v.length; k += 6) for (let s = 0; s < 24; s++) { const t = s / 24, q = 1 - t, a = v.slice(k - 2, k + 6); o.push(P[0].in([0, 1].map((i) => q*q*q*a[i] + 3*q*q*t*a[i+2] + 3*q*t*t*a[i+4] + t*t*t*a[i+6]))) } return o })
const SEEN = [[119.1, 47.2], [123.7, 54.2], [121, 81], [112.3, 101.6], [100.3, 117.6], [87, 120.9], [71.7, 124.4], [61.1, 122.2], [55.7, 122.3], [44.1, 115.3], [34.1, 111.5], [27.4, 100.9]].map(P[0].in) // Google's corners, clockwise
const dirs = [...SEEN.map((q) => angle(q, M0)), ...by(angle(SEEN.at(-1), M0), angle(SEEN[0], M0) + 2 * PI, 5).slice(0, 4)], COUNT = dirs.length
const meet = (h, m, g) => { const d = [cos(g), sin(g)]; let best; h.forEach((q, j) => { const k = h[(j + 1) % h.length], a = [q[0]-m[0], q[1]-m[1]], b = [k[0]-m[0], k[1]-m[1]], e = [b[0]-a[0], b[1]-a[1]], det = d[0]*e[1]-d[1]*e[0]; if (abs(det) < 1e-9) return; const r = (a[0]*e[1]-a[1]*e[0]) / det, u = (a[0]*d[1]-a[1]*d[0]) / det; if (r > 0 && u > -1e-6 && u < 1 + 1e-6) best = { at: j + u, q: [d[0]*r + m[0], d[1]*r + m[1]] } }); return best }
const through = (a, p, q, b) => [0, 1].map((i) => (-5*a[i] + 18*p[i] - 9*q[i] + 2*b[i]) / 6).concat([0, 1].map((i) => (2*a[i] - 9*p[i] + 18*q[i] - 5*b[i]) / 6), b) // one side as a curve through two places on it
const hullOf = (p) => (p.hull ??= convex([...corners.map(p.R).map((q) => p.in([q[0] + p.x, q[1] + p.y]))]))
// its corners stay where they are, seen from the mouth, each a little further out or in than the smooth shell, so that it is as hewn as Google's from every side
const HEWN = by(0, 1, COUNT).map((_, i) => 1 + [.004, .006, -.01, .01, -.006, .01, -.008, .004, .002, -.01, .01, -.002][i % 12])
const smoothRing = Array.from({ length: 5 }, (_, j) => Array.from({ length: j ? 48 : 72 }, (_, i) => skinAt(i / (j ? 24 : 36) * PI, [1, .93, .78, .55, .28][j]))).flat().concat([skinAt(0, 0)])
// on the side of the mouth it ends in the middle of the dark strip, along the edge that is nearer to us
const seam = (p, i) => { const w = [12, 62, 118, 168][i] * RAD, R = S * SKIN; return [Math.sign(SEEN.at(-1)[0]) * R * cos(w), -min(.45, p.z) * R * sin(w) - LIP * .55 * p.s] }
const seen = (p) => { const h = convex(smoothRing.map((c) => p.in(add(p.R(c), [p.x, p.y, 0])))), m = middle(p), c = dirs.map((g, i) => { if (i >= SEEN.length) return seam(p, i - SEEN.length); const q = meet(h, m, g).q; return q.map((x, k) => m[k] + (x - m[k]) * (1 + (HEWN[i] - 1) * smooth(-6, -26, q[1]))) }), bow = c.map((a, i) => apart(angle(c[(i + 1) % COUNT], a), angle(a, c[(i + COUNT - 1) % COUNT])) / 9)
  return [...c[0], ...c.flatMap((a, i) => { const b = c[(i + 1) % COUNT], o = min(i > SEEN.length - 2 ? .1 : .05, bow[i], bow[(i + 1) % COUNT]), w = [(b[1] - a[1]) * o, (a[0] - b[0]) * o], third = (t) => [a[0] + (b[0]-a[0]) * t + w[0], a[1] + (b[1]-a[1]) * t + w[1]]; return through(a, third(1/3), third(2/3), b) })] }
const google = (() => { const c = dirs.map((g) => meet(ring, M0, g)), L = ring.length, along = (t) => { t = ((t % L) + L) % L; const i = Math.floor(t), a = ring[i], b = ring[(i + 1) % L]; return mix(a, b, t - i) }; return [...c[0].q, ...c.flatMap((a, i) => { const b = c[(i + 1) % COUNT]; let w = b.at - a.at; w -= L * round(w / L); return through(a.q, along(a.at + w/3), along(a.at + w*2/3), b.q) })] })()
const husk = drawn(P.map((p) => [p.t, [mix(seen(p), google, still(p, 2, 22))]]), { fill: '#8e4d2f', hint: 'husk', much: 1.6 })
// ---- what lies on the husk. What goes round the edge of the view gets thinner towards it, and there it is nothing.
const axes = (p) => { const e = [p.R(E1), p.R(E2), p.n]; return { e, eye: e.map((q) => q[2]) } }
const show = (p, { e }, k) => p.in([0, 1].map((i) => (i ? p.y : p.x) + e[0][i]*k[0] + e[1][i]*k[1] + e[2][i]*k[2])), A0 = axes(P[0])
const lift = (at) => { const way = ([a, b]) => { const z = Math.sqrt(max(.0004, 1 - a*a - b*b)); return unit(A0.e.map((e) => e[0]*a + e[1]*b + e[2]*z)) }, off = (a) => { const q = show(P[0], A0, on(way(a))); return hypot(q[0]-at[0], q[1]-at[1]) + (hypot(...a) > .999 ? 99 : 0) + (way(a)[2] > -.02 ? 50 : 0) }; let a = [.5, .6], best = off(a), step = .4
  while (step > 1e-4) { let moved = false; for (const g of by(0, 2 * PI, 8)) { const b = [a[0] + cos(g) * step, a[1] + sin(g) * step], o = off(b); if (o < best) { best = o; a = b; moved = true } } if (!moved) step /= 2 } return way(a) }
// a mark lies flat on the husk where it faces q: along it runs `long`, so it narrows by itself as it comes to the edge of the view, and there it ends
const mark = (q, long, points) => { long = unit(add(long, times(q, -dot(long, q)))); const wide = cross(q, long)
  return { q, at: (p, a) => { const w = dot(q, a.eye), n = w > 0 ? q : unit(add(q, times(a.eye, -w))), c = times(on(n), .97), k = (.4 + .6 * max(0, w)) * smooth(.14, .26, w), m = smooth(.14, .34, w); return points.flatMap(([l, b]) => show(p, a, add(times(c, .97), times(long, l * k), times(wide, b * m)))) } } }
// Google's five notches, each in two curves
const FIVE = [[96.5,113.4,103.5,116.9,94.6,98.5,93.6,100.8,89.4,100.4,95.9,111.7,96.5,113.4],[106.4,97.8,105.9,98.5,111.7,78.1,105.1,84.7,105.7,85.3,100.2,101.6,106.4,97.8],[117.7,88.4,118.3,77.1,119.1,70.3,115,73,114.9,72.7,113.1,96,117.7,88.4],[80.4,118.7,86.9,117.4,72.8,108.6,72.3,108.4,65.4,109.3,77.3,117.9,80.4,118.7],[56.7,120.6,65.6,121.3,48.4,108.4,48.2,108.6,39.7,109.6,55.9,119.8,56.7,120.6]].map((v) => pairs(v).flatMap(P[0].in))
const lifted = FIVE.map((v) => { const p = pairs(v), a = p[0], b = p[3], m = mix(a, b, .5), l = hypot(b[0]-a[0], b[1]-a[1]), d = [(b[0]-a[0])/l, (b[1]-a[1])/l], q = lift(m), t = unit(cross(q, [0, 0, 1])), u = cross(q, t), on2 = (w) => { const o = show(P[0], A0, [0, 0, 0]), e = show(P[0], A0, w); return [e[0]-o[0], e[1]-o[1]] }, T1 = on2(t), U1 = on2(u), D = T1[0]*U1[1] - T1[1]*U1[0], x = (d[0]*U1[1] - d[1]*U1[0]) / D, y = (T1[0]*d[1] - T1[1]*d[0]) / D, far = min(1.15, hypot(x, y)); return mark(q, add(times(t, x), times(u, y)), p.map(([X, Y]) => [((X-m[0])*d[0] + (Y-m[1])*d[1]) * far, ((Y-m[1])*d[0] - (X-m[0])*d[1])])) })
const behind = lifted.map((d) => P.map((p) => dot(d.q, axes(p).eye) < .14))
const notches = lifted.map((d, k) => drawn(P.map((p) => [p.t, [mix(d.at(p, axes(p)), FIVE[k], still(p))]]), { fill: '#532d1d', hint: 'notch', much: 2, least: 5, loose: (i) => behind[k][i-1] && behind[k][i] && behind[k][i+1] }))
// ---- the hairs: rooted in the shell, drawn behind it, so that the shell itself shows and hides them; blown about by every knock, each with its own spring
const HAIRS = [[20.9,52,22,47.2,9.9,41.1,6.6,44.3,5.4,47,10,44.8,14.3,51.9,16.6,55.2,17.7,57.2,19.2,60],[27.2,38.4,29,34.3,29,33.5,27.3,29,27.3,25.9,33.3,30,33.1,36.8,33.5,36.4,30.7,38.8,28.3,40.8],[79.6,15.8,77,13.9,77.2,6,79,4.6,80.4,4,80.7,7.1,81.2,8,82,11.5,83.9,14.3,86.3,17],[105.5,26,105.4,22.6,105.4,18.1,105.9,16.3,105.6,16.9,106.8,11.5,109.1,12.7,109.5,15.5,107.9,11.4,111,32.6],[17.9,85.1,14.4,83,8.4,81.3,4.7,81.9,2.4,83.2,7,84.4,9.1,85.6,14,87.6,17.8,90.8,21.7,94.1]]
const ROOTS = [[[17, 55.5], [9, 43.5]], [[30.2, 39.6], [28, 28.5]], [[83, 16.4], [79.2, 5]], [[108.3, 29.3], [108.8, 12.6]], [[19.8, 90], [4.6, 82]]]
// more of them stand out of the shell where Google does not show it: each [moment, way on the screen at that moment, which of Google's shapes, length]
const MORE = [[CLIP, 236, 0, 12], [CLIP, 266, 2, 12]]
// how far the hairs of the rim are laid back along the shell, by the wind of the fall and the throw and by the ground
const BLOWN = [[14, 0], [20, .35], [25, 1], [OVER + .5, 1], [52, .4], [56, .4], [60, .4], [64, .05], [67, 0]]
const back = (R) => (v) => [dot(v, R(E1)), dot(v, R(E2)), dot(v, R(N))], LOOP = 3, STEPS = 1500, SWEPT = 9
const local = ROOTS.map(([a, b], j) => { const len = hypot(b[0]-a[0], b[1]-a[1]), ax = [(b[0]-a[0])/len, (b[1]-a[1])/len]; return { len, at: pairs(HAIRS[j]).map(([x, y]) => [(x-a[0])*ax[0] + (y-a[1])*ax[1], -(x-a[0])*ax[1] + (y-a[1])*ax[0]]) } })
const POSE = Array.from({ length: STEPS }, (_, s) => at(s / STEPS * 100))
const stood = (p, base, way, k0) => { const q = p.R(base), w = p.R(way), l = hypot(w[0], w[1]); return { x: p.x + q[0], y: p.y + q[1], g: atan2(w[1], w[0]), k: l * k0, z: w[2] } }
const ofRim = (j) => { const [a, b] = ROOTS[j], plane = (x, y) => add(times(E1, dot([x, y, 0], E1)), times(E2, dot([x, y, 0], M) / NZ)), base = plane(a[0] - C[0], a[1] - C[1]), way = add(plane(b[0]-a[0] + SWEPT * N[0], b[1]-a[1] + SWEPT * N[1]), times(N, -SWEPT)), { len } = local[j]
  return { ...local[j], see: (p) => { const w = still(p); const laid = track(BLOWN, p.t); return stood(p, add(times(base, 1 - .06 * (1 - w)), times(N, -5 * laid)), add(times(way, 1 - .75 * laid), times(N, -.85 * len * laid)), 1 / len) } } }
const ofShell = ([t, g, j, long]) => { const p = at(t), q = unit(back(p.R)([cos(g * RAD), sin(g * RAD), 0])); if (q[2] > -.05) q[2] = -.05; const n = unit(q), c = times(solid(on(n)), .95), w = unit(solid(add(n, [.3 * (j % 2 ? 1 : -1), .2, 0]))); return { ...local[j], see: (p) => stood(p, c, w, long / local[j].len) } }
const inside = (h, q) => h.every((a, i) => { const b = h[(i + 1) % h.length]; return (b[0]-a[0])*(q[1]-a[1]) - (b[1]-a[1])*(q[0]-a[0]) > 2.5 * hypot(b[0]-a[0], b[1]-a[1]) })
// what would go into the ground lies down on it
const pressed = (s, g, len) => { const room = (GROUND + 1 - s.y) / max(1, len * s.k); return sin(g) <= room ? g : cos(g) < 0 ? PI - Math.asin(max(-1, min(1, room))) : Math.asin(max(-1, min(1, room))) }
const poseAt = (t) => P[T.indexOf(t)]
const reach = [99, 99, 0, 0], late = [], hairs = [...[0, 1, 2, 3, 4].map(ofRim), ...MORE.map(ofShell)].map(({ len, at: points, see }, j) => {
  const whole = POSE.map(see), dt = LOOP / STEPS, om = 2 * PI * [3.9, 5, 4.4, 3.5, 4.2, 4.6, 3.8, 5.2][j], D = 10, bent = []; let o = 0, vo = 0
  for (let s = 0; s < STEPS * 4; s++) { const a = whole[s % STEPS], b = whole[(s + D) % STEPS], c = whole[(s + STEPS - D) % STEPS], ac = [(b.x + c.x - 2*a.x) / (D*D*dt*dt), (b.y + c.y - 2*a.y) / (D*D*dt*dt)], push = max(-700, min(700, (ac[0] * sin(a.g) - ac[1] * cos(a.g)) / len * .5)); const drag = -.95 * Math.tanh((-(b.x - c.x) * sin(a.g) + (b.y - c.y) * cos(a.g)) / (2*D*dt) / 420); vo += (push + om*om*(drag - o) - .5*om*vo) * dt; o += vo * dt; if (s >= STEPS * 3) bent.push(.8 * Math.tanh(o / .8)) }
  let g0 = null; const all = T.map((t) => { const p = poseAt(t), s = see(p), o = bent[min(STEPS - 1, round(t / 100 * STEPS))] * smooth(0, 5, t) * (1 - smooth(93, 100, t)); const g1 = pressed(s, s.g + o, len); let tx = s.x + cos(g1) * len * s.k, ty = s.y + sin(g1) * len * s.k; reach[0] = min(reach[0], tx); reach[1] = min(reach[1], ty); if (ty < 2 || tx < 1 || tx > 127 || ty > 126) late.push(`${t}:${j}:${tx.toFixed(0)},${ty.toFixed(0)}`); reach[2] = max(reach[2], tx); reach[3] = max(reach[3], ty); g0 = near(g1 / RAD - p.a, g0); const h = convex([...corners, ...mouth].map(p.R).map((q) => [q[0] + p.x, q[1] + p.y])), ways = [.4, .7, 1].map((l) => [s.x + cos(g1) * len * s.k * l, s.y + sin(g1) * len * s.k * l]); const [x, y] = p.in([s.x, s.y]); return { t, ...s, x, y, g: g0, hid: t > 0 && t < 100 && ways.every((q) => inside(h, q)) } })
  const lean = (key, much) => fit(all.map((s) => [s.t, key(s).map((x, n) => x / much[n])]), { slack: (i) => (all[i].hid && (all[i-1]?.hid ?? true) && (all[i+1]?.hid ?? true) ? 2.5 : 1) }).map(([t, v, e]) => [t, v.map((x, n) => x * much[n]), e])
  const G = all[0].g, moved = lean((s) => [s.x, s.y], [1.9, 1.9]).map(([t, v, e]) => [t, ...v.map((x) => (atRest(t) ? tenth(x) : round(x))), e]), turned = lean((s) => [s.g], [11]).map(([t, v, e]) => [t, round(v[0]), e]), sized = lean((s) => [s.k], [.16]).map(([t, v, e]) => [t, atRest(t) ? cent(all[0].k) : tenth(v[0]), 1, e])
  const c = cos((G - round(G)) * RAD), n = sin((G - round(G)) * RAD)
  return f.group('hair', { pivot: [0, 0], move: moved, turn: turned, size: sized }, f.outline([{ v: points.flatMap(([l, b]) => [l * c - b * n, l * n + b * c].map(tenth)), closed: true }], { fill: '#8e4d2f', hint: 'fibre' })) })
f.save(f.group('place', { move: keep((p) => [tenth(p.x), p.t % 100 ? tenth(p.y) : C[1]], .8, .8) }, f.group('tip', { pivot: [0, 0], turn: keep((p) => [round(p.a * 2) / 2], .8) }, hairs, husk, notches, band, open)))
// the same moment written once: it lies flat on its mouth three times
const file = new URL('../raw/coconut.svg', import.meta.url), once = readFileSync(file, 'utf8').replace(/(@keyframes [\w-]+ \{\n)([\s\S]*?)(\n\})/g, (_, a, body, z) => { const lines = body.split('\n'), start = /; animation-timing[^}]*(?= \})/.exec(lines[0])?.[0] ?? '', m = new Map(); if (start && !lines[0].startsWith('0%, ')) lines.push(lines.pop().replace(' }', start + ' }')); for (const l of lines) { const i = l.indexOf(' {'), k = l.slice(i); m.set(k, [...(m.get(k) ?? []), l.slice(0, i)]) } return a + [...m].map(([k, t]) => t.join(',') + k.replace(/([: ]-?)0\./g, '$1.').replace(' { ', '{').replace(' }', '}').replace(/([:;]) /g, '$1').replace(/bezier\(.*?\)/, (b) => b.replace(/ /g, '').replace(/0\./g, '.'))).join('\n') + z })
let short = once.replace(/(<path class="coconut-rim" d=")[^"]*/, '$1M0 0Z').replace(/^\.coconut-.*$/gm, (l) => l.replace(/ ?([{};:,]) /g, '$1').replace(' }', '}').replace('transform-origin:0px 0px;', '')); [...once.matchAll(/@keyframes ([\w-]+)/g)].forEach(([, k], i) => { short = short.replace(new RegExp(`(@keyframes |[ ,:])${k}(?= )`, 'g'), `$1coconut-${i + 1}`) })
writeFileSync(file, short); console.log('hair reach', reach.map((v) => v.toFixed(1)).join(' '), late.join(' ')); console.log('written once:', (short.length / 1000).toFixed(1) + ' KB', 'throw', (THROW / RAD).toFixed(0), 'spin', (HOME / RAD).toFixed(0), 'widest look', max(...P.map((p) => p.z)).toFixed(2), 'top', min(...P.map((p) => p.y + min(...[...corners, ...mouth].map((q) => p.R(q)[1])))).toFixed(1))

