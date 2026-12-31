import { readFileSync, writeFileSync } from 'node:fs'; import { food } from '../tools/stage.mjs'; import { bend, cubic } from '../tools/cubic.mjs'
const LAST = 102, on = (t) => Math.round((t / LAST) * 10000) / 100 // every moment below is a picture, 30 a second
const f = food('steak', { seconds: LAST / 30, story: 'The steak browns from below, is turned over once, slaps down browned side up and is eaten down to its bone; the bone falls out, and a new raw steak flops in.' })

// ---- THE SLAB ----
// Google's drawing is a slab seen from above at 32 degrees: every point has its place along the slab (x), across it (y) and in its depth (0 the raw face, 1 the browned one)
const rad = Math.PI / 180, TILT = 32, THICK = 14 / Math.sin(TILT * rad), MID = 60, X0 = 4.4, X1 = 124.3, D = .7
const clip = (x) => Math.min(1, Math.max(0, x)), smooth = (x) => { x = clip(x); return x * x * (3 - 2 * x) }, where = (x) => clip((x - X0) / (X1 - X0)), mix = (a, b, u) => a.map((z, i) => z + (b[i] - z) * u)
// measured on the drawing, column by column: x on the raw face and on the browned one, the far rim, the near rim on each, and where the far rim of the browned one differs
const COL = [[4.5, 4.4, 63, 63, 63], [9, 9, 51.2, 82.1, 82.5], [15.4, 15.5, 41.9, 91.2, 92], [25.4, 25.7, 36.8, 100.6, 100.2], [38.9, 39.4, 33.6, 106.6, 105.8], [55, 55.7, 31.3, 107.6, 107.2], [72, 73, 24.5, 103.9, 104.2], [88.1, 89.3, 9.3, 95.5, 96.6], [101.6, 103, 6, 85, 85.2], [111.6, 113.2, 8.3, 72.8, 73.4], [118.3, 119.7, 15.1, 59.4, 62.1], [122.2, 123.2, 22.1, 48, 48.7], [124, 124.3, 33.4, 33.4, 28, 28]]
// a pose: a how far it is turned (32 the raw face as Google drew it, 212 the browned one), tw how much the thin left end lags behind, l r n how far the left, the right and the near rim are bent off the plane, x y where its middle is
const turnAt = (P, s) => (P.a - P.tw * (1 - s) ** 1.3) * rad
const flat = (P, s, y, d) => { if (P.from) return flat(P.from, s, y, d) * (1 - P.u) + flat(P.to, s, y, d) * P.u; const v = y - MID, a = turnAt(P, s), q = clip(Math.min(s, 1 - s) * 12), thin = 1 - smooth((Math.abs(Math.sin(a)) - .56) / .4) * .5 * (1 - Math.sqrt(1 - (1 - q) ** 2)), off = P.l * clip((.62 - s) / .62) ** 2 + P.r * clip((s - .62) / .38) ** 2 + P.n * clip(v / 50) ** 2; return P.y + v * Math.cos(a) / Math.cos(TILT * rad) - off * Math.sin(a) + (d - .5) * THICK * Math.sin(a) * thin }
const pose = (o) => ({ a: TILT, tw: 0, l: 0, r: 0, n: 0, x: 64, y: 67, d: D, ...o }), at = (P, x, y) => [P.x + x - 64, y]
const amid = (P, Q, u) => ({ from: P, to: Q, u, a: P.a + (Q.a - P.a) * u, tw: P.tw + (Q.tw - P.tw) * u, x: P.x, d: P.d })
const lay = (d, P, depth) => bend(d, (x, y) => at(P, x, flat(P, where(x), y, depth)))
// a soft line through points: [handle, handle, point] for every step; open at its ends or closed
const line = (p, round) => { const n = p.length, g = (i) => (round ? p[(i + n) % n] : i < 0 ? [2 * p[0][0] - p[1][0], 2 * p[0][1] - p[1][1]] : i > n - 1 ? [2 * p[n - 1][0] - p[n - 2][0], 2 * p[n - 1][1] - p[n - 2][1]] : p[i]), o = []; for (let i = 0; i < (round ? n : n - 1); i++) { const [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; o.push([b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6], [c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6], c) } return o }
const split = ([a, b, c, d], u) => { const q = mix(a, b, u), r = mix(b, c, u), s = mix(c, d, u), v = mix(q, r, u), w = mix(r, s, u), m = mix(v, w, u); return [[a, q, v, m], [m, w, s, d]] }, shut = (p) => [{ v: p.flat(), closed: true }], E = COL.length - 1
// the silhouette: the far rim to the right, down the right end, the near rim back, up the left end
const hull = (P) => { const q = COL.map((c, i) => { const s = where(c[1]), a = [c[2], c[3]].map((y) => flat(P, s, y, 0)), b = [c[5] ?? c[2], c[4]].map((y) => flat(P, s, y, 1)), top = Math.min(...a, ...b), low = Math.max(...a, ...b), under = 1.4 * clip(Math.abs(Math.cos(turnAt(P, s))) * 2) * smooth((low - top) / 30)
  return [at(P, Math.min(...a) < Math.min(...b) ? c[0] : c[1], top + under), at(P, Math.max(...a) > Math.max(...b) ? c[0] : c[1], low)] }), p = [...q.map((z) => z[0]), ...q.map((z) => z[1]).reverse()]; return [p[0], ...line(p, true)] }
// what of the side is browned: a piece of the silhouette, so that both have one edge
const crust = (P) => { const h = hull(P), n = 3 * E, up = Math.sin(P.a * rad) >= 0, right = split(h.slice(n, n + 4), up ? P.d : 1 - P.d), left = split(h.slice(2 * n + 3, 2 * n + 7), up ? 1 - P.d : P.d), own = (y) => COL.map((c, i) => at(P, c[1], flat(P, where(c[1]), y(c), P.d)))
  if (up) { const p = own((c) => c[3] + (c[4] - c[3]) * P.d); p[0] = left[0][3]; p[E] = right[0][3]; return [p[0], ...line(p), ...right[1].slice(1), ...h.slice(n + 4, 2 * n + 4), ...left[0].slice(1)] }
  const p = own((c) => c[2]); p[0] = left[0][3]; p[E] = right[0][3]; return [h[0], ...h.slice(1, n + 1), ...right[0].slice(1), ...line([...p].reverse()), ...left[1].slice(1)] }

// ---- THE COLOURS AND THE BROWNED FACE ----
const RAW = f.parts, C = { side: '#fea8a6', crust: '#8a5630', fat: '#f0a25b', meat: '#a4683a', lit: '#cb8a4c', mark: '#6d4c42', bone: '#feebcc', tube: '#e0b98a', marrow: '#d46f1e', cut: '#e8383f', vein: '#fed5b6' }
const bar = (x, y, X, Y, w, W, b) => { const l = Math.hypot(X - x, Y - y), u = [(X - x) / l, (Y - y) / l], n = [-u[1], u[0]], p = (t, o) => [x + (X - x) * t + n[0] * (o + 4 * b * t * (1 - t)), y + (Y - y) * t + n[1] * (o + 4 * b * t * (1 - t))].join(' '), k = .67
  return `M${p(0, w / 2)}C${p(.33, w / 2)} ${p(.66, W / 2)} ${p(1, W / 2)}C${p(1 + W * k / l, W / 2)} ${p(1 + W * k / l, -W / 2)} ${p(1, -W / 2)}C${p(.66, -W / 2)} ${p(.33, -w / 2)} ${p(0, -w / 2)}C${p(-w * k / l, -w / 2)} ${p(-w * k / l, w / 2)} ${p(0, w / 2)}Z` }
const MEAT = [...RAW[3].d, ...RAW[4].d, ...cubic('M15 84.5C13 84 12.5 86.5 14.5 89C21 97.5 30 101.5 41 102.3C60 103.8 72 100.5 87 91C97 84.5 104 77 107.5 71C109 66 109 59 105.5 57C101 54.8 93 56.5 90 58.8C87.5 60.8 82.8 66.4 78.3 71.6C74 76.8 67.5 82.2 61.8 85C56 87.8 52 87.5 48.9 90.2C46.8 92 47.5 98 45 98.3C42.6 98.5 43 91 40 89.9C36 88.6 30 88.5 24 87.2C20 86.3 17.5 85.2 15 84.5ZM88 20.5C92.5 17.5 93.6 12.5 93.4 10.8C92.8 9.6 90 10.8 87.5 12.8C83 16.4 79 21 75.5 24C74.5 25.2 75 26 76.5 25.6C81 24.6 85 22.4 88 20.5Z')]
const RIM = (() => { const p = [...COL.map((c) => [c[1], c[5] ?? c[2]]), ...COL.slice(1, -1).map((c) => [c[1], c[4]]).reverse()]; return shut([p[0], ...line(p, true)]) })()
const BROWN = [['fat', RIM], ['meat', MEAT], ['lit', RAW[5].d], ['mark', cubic([bar(17, 74, 35, 44, 5.5, 6.5, 1.5), bar(31, 97, 60, 39, 6.5, 7, 2), bar(57, 99, 78, 60, 7, 6, 1.5), bar(83, 89, 98, 63, 6, 6.5, 1), bar(107, 45, 113.5, 24, 6, 5, 1)].join(''))]], BONE = [['bone', RAW[8].d], ['marrow', RAW[9].d]]
const MOST = [['#fed5b6', RAW[1].d], ['#dc0d28', [2, 3, 4, 7].flatMap((i) => RAW[i].d)], ['#ff5f5d', [5, 6].flatMap((i) => RAW[i].d)], ['#ffffff', RAW[8].d], ['#ffa8a7', RAW[9].d]]

// ---- THE POSES ----
const BITE = [46, 54, 62, 69], FREE = 72, IN = 79, HIT = 86
const cook = [[0, {}], [3, {}], [11, { l: 11, n: 5, r: 3 }], [14, { a: 27, l: -2 }], [19, { a: 66, tw: 17, l: -11, y: 65 }], [23, { a: 121, tw: 25, l: -6, y: 63 }], [30, { a: 210, tw: 4, l: -10, y: 60 }], [33, { a: 212, l: 3, y: 60 }], [37, { a: 212, l: -5, y: 60 }], [41, { a: 212, y: 60 }]].map(([t, o]) => [t, pose(o)])
const fresh = [[HIT, { a: 46, l: 26, r: 5, n: 3, y: 70 }], [HIT + 4, { a: 29, l: -5 }], [HIT + 8, { a: 33, l: 6 }], [HIT + 12, {}]].map(([t, o]) => [t, pose(o)])
const DONE = cook.at(-1)[1], sear = (t) => 1 - (1 - D) * smooth((t - 2) / 9)
// ---- WRITING ----
// all outlines are written in fifths of a unit, as whole numbers
const FINE = 5, list = (p) => { const v = p.flat().map((z) => Math.round(z * FINE)); let i = -2; return () => { i = (i + 2) % v.length; return [v[i], v[i + 1]] } }, fine = (d) => bend(d, (x, y) => [Math.round(x * FINE), Math.round(y * FINE)]), pts = (d) => d.flatMap((p) => p.v)
const small = (...k) => `<g transform="scale(${1 / FINE})">${k.flat().join('')}</g>`
const moving = (keys, make, fill, hint) => { if (keys[0][0] > 0) keys = [[0, keys[0][1]], ...keys]; const d = make(keys[0][1]); return f.outline(fine(d), { fill, hint, shape: [...keys.map(([t, P, c]) => [on(t), list(pts(make(P))), c ?? 'even']), ...(keys.at(-1)[0] < LAST ? [[100, list(pts(d))]] : [])] }) }
const only = (hint, spans, ...k) => { const o = spans[0][0] > 0 ? [[0, 0, 'hold']] : []; for (const [a, b] of spans) { o.push([on(a), 1, 'hold']); if (b < LAST) o.push([on(b), 0, 'hold']) } o.push([100, spans.at(-1)[1] < LAST ? 0 : 1]); return f.group(hint, { fade: o }, k) }
const soft = { 3: 'glide', 11: 'glide', 0: 'glide', 33: 'glide', 37: 'glide', 41: 'hold' }, ease = (l) => l.map(([t, P], i) => [t, { ...P, d: t < 14 ? sear(t) : D }, soft[t] ?? (t >= HIT + 4 ? 'glide' : 'even')])
const first = ease(cook), second = ease(fresh), stay = (P, t, c) => [t, P, c], key = (t) => first.find((k) => k[0] === t)[1], begun = [[IN, second[0][1], 'even'], ...second]
// where a far rim becomes the near one the outline needs a moment of its own
const turning = [...first, [21, amid(key(19), key(23), .5), 'even'], [27.5, amid(key(23), key(30), 4.5 / 7), 'even']].sort((a, b) => a[0] - b[0]), whole = [...turning, ...begun]

// where the twisted slab is seen exactly from its edge: the raw face shows on the left of it, the browned one on the right
const edgeOn = (t) => { let i = 1; while (i < first.length - 1 && t > first[i][0]) i++; const [a, P] = first[i - 1], [b, Q] = first[i], u = clip((t - a) / (b - a)); for (let x = 128; x > 0; x -= .25) { const s = where(x); if (Math.cos(turnAt(P, s)) * (1 - u) + Math.cos(turnAt(Q, s)) * u > 0) return x } return -4 }
const EDGE = [19, 19.5, 20, 20.5, 21, 21.33, 21.67, 22, 22.33, 22.67, 23].map((t) => [t, edgeOn(t)])
const slide = [[0, 0, 0], ...EDGE.map(([t, x], i) => [on(t), x - 130, 0, i ? 'even' : 'even']), [on(24), -134, 0, 'hold'], [on(IN), 0, 0], [100, 0, 0]]
const leftOf = f.group('edge', { move: slide }, f.outline('M-40 -200H130V330H-40Z', { fill: '#ffffff', hint: 'edge' })), rightOf = f.group('edge', { move: slide }, f.outline('M130 -200H300V330H130Z', { fill: '#ffffff', hint: 'edge' }))

// ---- THE BITES ----
// each leaves a piece of the rim and a torn edge between: arcs of teeth, each its own width and depth; everything is measured in the picture, on the browned steak as it lies
const face = lay(RIM, DONE, 1)[0].v, SEG = Array.from({ length: (face.length - 2) / 6 }, (_, i) => [6, 4, 2, 0].map((k) => [face[i * 6 + k], face[i * 6 + k + 1]])).reverse()
const bez = ([a, b, c, d], u) => [0, 1].map((k) => (1 - u) ** 3 * a[k] + 3 * u * (1 - u) ** 2 * b[k] + 3 * u * u * (1 - u) * c[k] + u ** 3 * d[k])
const near = ([x, y], segs) => { let b = [1e9]; segs.forEach((s, i) => { for (let u = 0; u <= 1; u += .01) { const p = bez(s, u), l = Math.hypot(p[0] - x, p[1] - y); if (l < b[0]) b = [l, i, u, p] } }); return b.slice(1) }
const between = (segs, [i, u], [j, w]) => { const o = []; for (let k = i; ; k = (k + 1) % segs.length) { let s = segs[k]; if (k === j && (k !== i || w > u)) { s = split(s, w)[0]; if (k === i) s = split(s, u / w)[1]; o.push(s); break } o.push(k === i ? split(s, u)[1] : s); if (o.length > 99) throw new Error('rim') } return o }
const teeth = (p, deep) => p.slice(1).map(([x, y], i) => { const [a, b] = p[i], l = Math.hypot(x - a, y - b), n = [(y - b) / l, -(x - a) / l], d = deep[i]; return [[a, b], [a + (x - a) * .2 + n[0] * d, b + (y - b) * .2 + n[1] * d], [a + (x - a) * .8 + n[0] * d, b + (y - b) * .8 + n[1] * d], [x, y]] })
const back = (segs) => [...segs].reverse().map((s) => [...s].reverse()), run = (segs) => segs.flatMap((s) => s.slice(1)), low = (segs, h) => segs.map((s) => s.map(([x, y]) => [x, y + h]))
const ribbon = (segs, from, to) => segs.flatMap((s) => { // cut where an arc turns back, so that no piece lies over itself
  let c = [s]; for (let u = .02; u < .99; u += .02) if ((bez(s, u)[0] - bez(s, u - .02)[0]) * (bez(s, u + .02)[0] - bez(s, u)[0]) < 0) { c = split(s, u); break } return c.map((q) => { if (q[3][0] < q[0][0]) q = [...q].reverse(); const a = q.map(([x, y]) => [x, y + from]), b = q.map(([x, y]) => [x, y + to]).reverse(); return { v: [...a, a[3], b[0], b[0], ...b.slice(1)].flat(), closed: true } }) })
const inside = (d) => { const poly = d.map(({ v }) => { const o = []; for (let i = 0; i + 7 < v.length; i += 6) for (let u = 0; u < 1; u += .05) o.push(bez([0, 2, 4, 6].map((k) => [v[i + k], v[i + k + 1]]), u)); return o }); return ([x, y]) => poly.some((p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c }) }
const lean = inside(lay(MEAT, DONE, 1)), fatOf = (segs) => segs.flatMap((s) => { const o = []; let a = null; for (let u = 0; u <= 1.0001; u += .02) { const fat = !lean(bez(s, u)); if (fat && a === null) a = u; if ((!fat || u > .99) && a !== null) { if (u - a > .05) o.push(split(split(s, Math.min(1, u))[0], a / Math.min(1, u))[1]); a = null } } return o })
// the rim to the right of the bites runs from the far side (from) over the right end to the near side (to); the torn edge goes back from there
const CUTS = [
  { from: [9, 35], to: [70, 87], mid: [[54, 72], [47, 52], [27, 46]], deep: [6, 5, 7, 5] },
  { from: [42, 8], to: [80, 98], mid: [[79, 74], [68, 51], [62, 30]], deep: [3, 7, 5, 6] },
  { from: [87, 16], to: [99, 107], mid: [[97, 87], [99, 58], [88, 36]], deep: [2, 1, 5, 4] }]
const H = 14, DARK = H * (1 - D), under = hull(DONE), belly = Array.from({ length: E }, (_, i) => under.slice(3 * (E + 1 + i), 3 * (E + 1 + i) + 4)), inner = crust(DONE), band = Array.from({ length: E }, (_, i) => inner.slice(3 * (E + 1 + i), 3 * (E + 1 + i) + 4))
const state = ({ from, to, mid, deep }) => { const A = near(from, SEG), B = near(to, SEG), rim = between(SEG, A, B), torn = teeth([B[2], ...mid, A[2]], deep), left = shut([A[2], ...run(rim), ...run(torn)])
  const till = (segs) => { let b = [1e9]; segs.forEach((s, i) => { for (let u = 0; u <= 1; u += .01) { const l = Math.abs(bez(s, u)[0] - B[2][0]); if (l < b[0]) b = [l, i, u] } }); return between(segs, [0, 0], b.slice(1)) }, end = near([124.3, 85], SEG), top = between(SEG, end, B)
  const strip = (segs) => shut([top[0][0], ...run(top), top.at(-1)[3], segs.at(-1)[3], segs.at(-1)[3], ...run(back(segs)), segs[0][0], top[0][0], top[0][0]])
  return { left, side: [[C.side, strip(till(belly))], [C.crust, strip(till(band))]], wall: [[C.cut, ribbon(torn, DARK - .4, H)], [C.vein, ribbon(fatOf(torn), DARK - .4, H)], [C.crust, ribbon(torn, 0, DARK)]] } }
const STATES = CUTS.map(state), paint = (l, hint) => l.map(([c, d]) => f.outline(fine(d), { fill: c, hint }))
// the bone is a short tube; it stands in the meat, and teeth go round it
const ring = lay(RAW[8].d, DONE, 1), marrow = lay(RAW[9].d, DONE, 1), RSEG = Array.from({ length: (ring[0].v.length - 2) / 6 }, (_, i) => [0, 2, 4, 6].map((k) => [ring[0].v[i * 6 + k], ring[0].v[i * 6 + k + 1]])), tube = [...ribbon(RSEG, 0, H)]
const bone = [...paint([[C.tube, tube], [C.tube, bend(ring, (x, y) => [x, y + H])]], 'tube'), ...paint([[C.bone, ring], [C.marrow, marrow]], 'bone')]
// how much of the browned face is left: a window with one shape for every state
const left = [[0, BITE[0], 'M-60 -60H190V190H-60Z'], ...STATES.map((q, i) => [BITE[i], BITE[i + 1], q.left])].map(([a, b, d]) => only('left', a ? [[a, b]] : [[0, b], [IN, LAST]], f.outline(fine(typeof d === 'string' ? cubic(d) : d), { fill: '#ffffff', hint: 'left' }))).join('')

// ---- TOGETHER ----
const jerk = (b, x, y, a) => [[b, 0, 0, 0], [b + 1.5, x, y, a], [b + 4, -x * .25, 0, -a * .3], [b + 7, 0, 0, 0]], jerks = [[0, 0, 0, 0], ...jerk(BITE[0], -3, 2, -3.5), ...jerk(BITE[1], -3, -1, 3), ...jerk(BITE[2], -3.5, 1, -4), [BITE[3], 0, 0, 0], [LAST, 0, 0, 0]]
const tug = (...k) => f.group('tug', { pivot: [93, 78], move: jerks.map(([t, x, y]) => [on(t), x, y]), turn: jerks.map(([t, , , a]) => [on(t), a]) }, k)
const drop = f.group('bone-fall', { pivot: [93, 79], move: [[0, 0, 0, 'hold'], [on(BITE[3]), 0, 0, 'rise'], [on(FREE), -2, -4, 'fall'], [on(FREE + 7), -10, 78, 'hold'], [100, 0, 0]], turn: [[0, 0, 'hold'], [on(BITE[3]), 0, 'rise'], [on(FREE), 9, 'fall'], [on(FREE + 7), -50, 'hold'], [100, 0]] }, small(bone))
const rawKeys = [...first.filter(([t]) => t <= 23).map((k) => (k[0] === 23 ? [k[0], k[1], 'hold'] : k)), ...begun], brownKeys = first.filter(([t]) => t >= 19)
const fall = f.group('fall', { move: [[0, 0, 0, 'hold'], [on(IN), 0, -132, 'fall'], [on(HIT), 0, 0], [100, 0, 0]] },
  only('slab', [[0, BITE[0]], [IN, LAST]], small(moving(whole, (P) => shut(hull(P)), C.side, 'side'), only('crust', [[2, BITE[0]]], moving(turning, (P) => shut(crust(P)), C.crust, 'crust')))),
  only('raw', [[0, 23], [IN, LAST]], f.window('raw', leftOf, small(MOST.map(([c, d]) => moving(rawKeys, (P) => lay(d, P, 0), c, 'raw'))))))
const walls = STATES.map((s, i) => only('bitten', [[BITE[i], BITE[i + 1]]], small(paint(s.side, 'rim'), paint(s.wall, 'torn'), i === 2 ? paint([[C.tube, tube]], 'tube') : [])))
const browned = only('browned', [[19, BITE[3]]], f.window('browned', rightOf, small(f.window('left', left, BROWN.map(([c, d]) => moving(brownKeys, (P) => lay(d, P, 1), C[c], 'brown'))), BONE.map(([c, d]) => moving(brownKeys, (P) => lay(d, P, 1), C[c], 'brown')))))
const lift = f.group('toss', { move: [[0, 0, 0], [on(14), 0, 0, 'rise'], [on(20.2), 0, -24, 'fall'], [on(27.5), 0, 0], [100, 0, 0]] }, fall, tug(walls, browned))
f.save(lift, only('bone', [[BITE[3], IN]], drop))

// ---- SHORTER ----
// moments that say the same are written once, and a handle that mirrors the one before it is left out
const file = new URL('../raw/steak.svg', import.meta.url).pathname
const brief = (paths) => { const read = paths.map((d) => [...d.matchAll(/([MZ])([^MZ]*)/g)].map(([, k, v]) => (k === 'Z' ? null : v.match(/-?[\d.]+/g).map(Number)))), out = read.map(() => ''); read[0].forEach((p, k) => { if (!p) { out.forEach((_, j) => { out[j] += 'Z' }); return } out.forEach((_, j) => { out[j] += `M${read[j][k][0]} ${read[j][k][1]}` }); let mode = ''
  for (let i = 2; i < p.length; i += 6) { const all = read.map((r) => [r[k].slice(i, i + 6), i > 2 ? r[k].slice(i - 6, i) : null]), flat = all.every(([v]) => Math.hypot(v[0] - v[4] / 3, v[1] - v[5] / 3) < .9 && Math.hypot(v[2] - v[4] * 2 / 3, v[3] - v[5] * 2 / 3) < .9), same = !flat && mode !== 'l' && all.every(([v, w]) => w && Math.abs(w[4] - w[2] - v[0]) < 1.6 && Math.abs(w[5] - w[3] - v[1]) < 1.6), now = flat ? 'l' : same ? 's' : 'c'
    all.forEach(([v], j) => { const q = flat ? v.slice(4) : same ? v.slice(2) : v; out[j] += (now === mode ? ' ' : now) + q.join(' ') }); mode = now } }); return out }
const once = readFileSync(file, 'utf8').replace(/(@keyframes [\w-]+ \{\n)([\s\S]*?)(\n\})/g, (_, a, b, c) => { const rows = b.split('\n').map((l) => /^([^{]+) (\{.*)$/.exec(l).slice(1)), d = rows.map(([, w]) => /path\("([^"]+)"\)/.exec(w)?.[1]); if (d[0]) brief(d).forEach((n, i) => { rows[i][1] = rows[i][1].replace(d[i], n) }); const twin = rows.slice(0, -1).find((r) => r[1].startsWith(rows.at(-1)[1].replace(/ \}$/, ''))); if (twin) rows.at(-1)[1] = twin[1]; const says = new Map(); for (const [at, what] of rows) says.set(what, [...(says.get(what) ?? []), at]); return a + [...says].map(([what, at]) => `${at.join(', ')} ${what}`).join('\n') + c }).replace(/ d="([^"]+)"/g, (_, d) => ` d="${brief([d])[0]}"`)
const dark = [...once.matchAll(/@keyframes ([\w-]+-fade[\w-]*) \{\n0%[^{]*\{ opacity: 0[;} ]/g)].map((m) => m[1]), hidden = once.replace(/(\.[\w-]+ \{ )(animation: ([\w-]+) )/g, (all, a, b, k) => (dark.includes(k) ? `${a}opacity: 0; ${b}` : all)).replace(/(class="steak-(?:brown|crust)[\w-]*") d="[^"]+"/g, '$1 d="M0 0"')
writeFileSync(file, hidden); console.log(hidden.length, 'bytes of 45000')
