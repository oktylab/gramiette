import { food, still, press } from '../tools/stage.mjs'; import { cubic, bend } from '../tools/cubic.mjs'
const f = food('yoghurt', { seconds: 3.4, from: 'cereal', story: 'The spoon stirs the thick yoghurt and drags the berries round with it, then pulls it up into a long peak that tears off, falls back and curls over.' })
// --- helpers: a smooth outline through points; an outline that turns into another one; groups that stand still
const smooth = (pts, closed = true) => { const n = pts.length, p = (i) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]), r = (v) => +v.toFixed(1); let s = `M${r(pts[0][0])} ${r(pts[0][1])}`; for (let i = 0; i < (closed ? n : n - 1); i++) { const [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)]; s += `C${r(b[0] + (c[0] - a[0]) / 6)} ${r(b[1] + (c[1] - a[1]) / 6)} ${r(c[0] - (d[0] - b[0]) / 6)} ${r(c[1] - (d[1] - b[1]) / 6)} ${r(c[0])} ${r(c[1])}` } return s + (closed ? 'Z' : '') }
const into = (d) => { const v = cubic(d).flatMap((p) => p.v); let i = 0; return () => { const q = [v[i], v[i + 1]]; i = (i + 2) % v.length; return q } }
const at = (x, y, deg, k, ...kids) => `<g transform="translate(${+x.toFixed(2)} ${+y.toFixed(2)})${deg ? ` rotate(${deg})` : ''}${k !== 1 ? ` scale(${k})` : ''}">${kids.flat().join('')}</g>`
const WHITE = '#ffffff', SHADE = '#cddcec', C = [64.5, 51.5], rad = Math.PI / 180
// --- how far the stirring has come: one full round, slow, fast, slow
const stir = [[0, 0], [15, 0], [21, 30], [25.5, 74], [31, 142], [36, 208], [41, 270], [47, 325], [54, 354], [60, 360], [100, 360]], stirs = stir.slice(1, -1)
// --- the groove: a spiral lying on the surface, seen from a little above
const groove = (turn) => smooth(Array.from({ length: 12 }, (_, i) => { const u = i / 11, r = 17 + 27 * u, a = (turn + 430 * u) * rad; return [C[0] + r * Math.cos(a) * 1.02, C[1] + 1.5 + r * .19 * Math.sin(a) - (1 - u) * 1.5] }), false)
const spiral = f.outline(groove(0), { stroke: SHADE, width: 2.2, hint: 'groove', shape: stir.map(([t, a]) => [t, into(groove(a)), 'even']) })
// --- the berries, carried round on the yoghurt
const berry = still('berry').parts, red = (k, deg) => { const c = Math.cos(deg * rad) * k, q = Math.sin(deg * rad) * k, d = (i) => bend(berry[i].d, (x, y) => [(x - 65) * c - (y - 66) * q, (x - 65) * q + (y - 66) * c - 4].map((v) => +v.toFixed(1))); return [[0], [1], [4], [5], [7, 8, 9, 13, 14]].map((l) => f.outline(l.flatMap(d), { fill: berry[l[0]].fill, hint: 'berry' })) }
const blue = () => f.dot(0, 0, 6.3, '#3f51b5', 'blue') + f.outline('M-6.2 1.2C-3 4.4 3 4.2 6.2 .8C6.4 8.2 -5.6 8.6 -6.2 1.2Z', { fill: '#283593', hint: 'blue-shade' }) + f.outline('M-.6 -3.4L1 -4.8L1.8 -3L4 -2.6L2.6 -1.2L3 .6L.8 0L-1 1.2L-1.4 -.8L-3.4 -1.6L-1.8 -2.6L-2.4 -4.4Z', { fill: '#283593', hint: 'blue-crown' }) + f.outline('M-4.8 -.6C-4.8 -2 -4.2 -3 -3.4 -3.8', { stroke: '#9fa8da', width: 1.3, hint: 'blue-shine' })
const spot = (a) => [37 * Math.cos(a * rad), 7.4 * Math.sin(a * rad)]
const ways = (a0) => { const [x0, y0] = spot(a0); return [[0, 0, 0], ...stirs.map(([t, a]) => { const [x, y] = spot(a0 + a); return [t, x - x0, y - y0, 'even'] }), [100, 0, 0]] }
const crossing = (a0) => { const out = []; for (let t = 0, last = Math.sin(a0 * rad) > 0; t <= 100; t += .1) { const i = stir.findLastIndex((k) => k[0] <= t), [a, b] = [stir[i], stir[i + 1] ?? stir[i]], now = Math.sin((a0 + a[1] + (b[1] - a[1]) * ((t - a[0]) / (b[0] - a[0] || 1))) * rad) > (last ? -1e-9 : 1e-9); if (now !== last) out.push([+t.toFixed(1), now]); last = now } return out }
const cache = {}, sunk = (wide, low, art) => { cache[wide] ??= f.window('sunk', lip(wide, low), '|').split('|'); return cache[wide].join(art) }
const lip = (wide, low) => f.outline(`M-14 -20H14V${low - 2}H${wide}C${wide * .8} ${low + .6} ${wide * .4} ${low - .4} 0 ${low + .4}C${-wide * .4} ${low - .6} ${-wide * .7} ${low + .8} ${-wide} ${low - 2}H-14Z`, { fill: WHITE, hint: 'lip' })
const rider = (a0, low, wide, tip, art) => { const [x0, y0] = spot(a0), cross = crossing(a0), front = Math.sin(a0 * rad) > 0, show = (side) => [[0, +(front === side), 'hold'], ...cross.map(([t, now]) => [t, +(now === side), 'hold']), [100, +(front === side)]]
  const one = f.group('tumble', { pivot: [0, 4], turn: [[0, 0], [15, 0], [24, tip], [35, -tip * .7], [46, tip * .8], [60, 0], [100, 0]] }, art)
  return [false, true].map((side) => at(C[0] + x0, C[1] + y0, 0, 1, f.group(side ? 'near' : 'far', { fade: show(side) }, f.group('rider', { move: ways(a0) }, sunk(wide, low, one))))) }
const berries = [rider(338, 5.4, 12, 9, red(.165, 10)), rider(168, 5.4, 12, -9, red(.175, -14)), rider(8, 5, 6.6, 9, at(0, 0, 14, 1, blue())), rider(136, 5, 6.6, -9, blue()), rider(102, 5, 6.6, 9, at(0, 0, -20, 1, blue()))], far = berries.map((b) => b[0]), near = berries.map((b) => b[1])
// --- the peak: eleven points for each pose. White in front of its own shade
const base = [52, 53], poses = {
  curl: [[-26, 3], [-18, -6], [-12, -17], [-5, -27], [4, -31], [12, -26], [9.5, -21.5], [7, -17], [14, -7], [25, 3], [0, 8]],
  lean: [[-26, 3], [-18, -6], [-13, -17], [-8, -28], [0, -34], [8, -31], [7, -25], [6, -17], [13, -7], [25, 3], [0, 8]],
  flop: [[-26, 3], [-18, -5], [-11, -14], [-3, -22], [6, -25], [15, -18], [12, -14], [9, -12], [16, -5], [26, 3], [0, 8]],
  flat: [[-26, 3], [-18, 1], [-11, 0], [-5, -.6], [2, -.8], [8, -.6], [11, -.2], [14, .2], [18, 1], [25, 3], [0, 8]],
  heap: [[-27, 3], [-17, -4], [-9, -8], [-4, -10], [1, -10.6], [5, -10], [7, -9], [10, -7], [17, -3], [27, 3], [0, 8]],
  pull: [[-26, 3], [-13, -5], [-6, -16], [-5, -24], [-6, -31], [8, -31], [6.4, -24], [6.6, -16], [13, -5], [26, 3], [0, 8]],
  thin: [[-24, 3], [-12, -5], [-3.6, -17], [-1.4, -27], [-2.6, -38], [5.4, -38], [3.4, -27], [5, -17], [13, -5], [24, 3], [0, 8]],
  torn: [[-24, 3], [-13, -5], [-5, -15], [-1.6, -23], [.6, -30], [1.8, -30], [3.4, -23], [5.6, -15], [13, -5], [24, 3], [0, 8]],
  squat: [[-28, 3], [-20, -4], [-12, -10], [-5, -14], [2, -15.5], [8, -13], [10, -11], [12, -9], [20, -3], [28, 3], [0, 8]] }
const pose = (n, body) => smooth(poses[n].map(([x, y], i) => { const k = body ? (i === 5 ? 1.6 : [6, 7].includes(i) ? 3 : i === 8 ? 4 : 0) * Math.min(1, -poses[n][4][1] / 24) : 0; return [base[0] + x - k, base[1] + y - (i === 5 && body ? .6 : 0)] }))
const act = [[0, 'curl'], [10, 'curl'], [14, 'lean', 'fall'], [20, 'flat'], [50, 'flat'], [55, 'heap', 'rise'], [61, 'pull'], [65.5, 'thin', 'fall'], [66.5, 'torn', 'fall'], [70, 'squat', 'rise'], [76, 'lean'], [82, 'flop'], [87.5, 'lean'], [93, 'curl'], [100, 'curl']]
// only the right half of the shade is ever seen
const right = (n) => { const all = pose(n).slice(1, -1).split('C'), ends = all.map((c, i) => c.split(' ').slice(i ? -2 : 0).join(' ')); return `M${ends[4]}C${all.slice(5, 10).join('C')}L${ends[10]}Z` }
const peak = f.outline(right('curl'), { fill: SHADE, hint: 'peak-shade', shape: act.map(([t, n, e]) => [t, into(right(n)), e ?? 'glide']) }) + f.outline(pose('curl', true), { fill: WHITE, hint: 'peak', shape: act.map(([t, n, e]) => [t, into(pose(n, true)), e ?? 'glide']) })
// --- the spoon: Google's handle and the head it hides; stirs in a ring, lifts out level, goes back in
const P = [73, 58], level = 27, ringAt = (a) => [C[0] + 25 * Math.cos(a * rad), C[1] + 1 + 6 * Math.sin(a * rad)]
const way = [[0, 0, 0, 0], [9, 0, 0, 0], [14, 7, -4, 5, 'fall'], ...[[21, 100], [26, 165], [31, 225], [36, 290], [41, 352], [46, 420]].map(([t, a]) => { const [x, y] = ringAt(a); return [t, x - P[0], y - P[1], (P[0] - x) * .5, 'even'] }), [51, -2, 0, 4], [55, -6, 2, 10, 'rise'], [61, -4, -33, 27], [65.5, -4, -40, 28, 'rise'], [68.5, 1, -48, 31], [74.5, 19, -39, 12, 'fall'], [81, 7, 3, -7, 'rise'], [86, -.6, -1.4, 1.4], [91, 0, 0, 0], [100, 0, 0, 0]]
const wet = way.map((k) => [k[0], k[0] > 53 ? 0 : k[1], k[0] > 53 ? -4 : k[2], k[4] ?? 'glide']); wet[0] = [0, 0, 0]; wet.splice(-3, 3, [86, 0, -1], [91, 0, 0], [100, 0, 0])
const handle = [5, 6, 7].map((i) => f.outline(bend(f.parts[i].d, (x, y) => (y > 60 ? [73.6 + (x - 75.4) * .62, y] : [x, y])), { fill: f.parts[i].fill, hint: 'handle' })).join('') + f.part(8)
const head = at(73, 60, -level, 1, f.outline('M-8 -2L3 0L1 5C-3 6.4 -6 8 -8 9.4Z', { fill: '#c8c8c8', hint: 'neck' }), f.outline('M.7 4.7L2.8 6.1C-1 7.6 -5 9.8 -9 11.3L-9 8.4C-5 7 -2 5.8 .7 4.7Z', { fill: '#9d9c9c', hint: 'neck-shade' }), f.outline(f.oval(-16, -1, 18.4, 5.6), { fill: '#e0e0e0', hint: 'head' }),
  f.outline('M-33 -1C-33 -8 -27 -8 -24 -11C-20 -16 -11 -15 -9 -10C-6 -8 1 -7 1 -1C-2 5 -30 5 -33 -1Z', { fill: SHADE, hint: 'load-shade' }), f.outline('M-33 -1C-33 -8 -27 -8 -24 -11C-20 -16 -14 -15 -13 -10C-12 -6 -6 -6 -5 -1C-8 5 -30 5 -33 -1Z', { fill: WHITE, hint: 'load' }),
  f.outline('M-34.3 -.4C-28 4.8 -8 5.4 1 1.4C0 7 -10 10.6 -18 10.4C-27 10 -32.6 7 -33.6 1.6Z', { fill: '#c8c8c8', hint: 'head-front' }), f.outline('M-30.6 7C-26 11 -14 11 -6 8.4C-10 12.4 -17 13 -22 12C-26 11.2 -29 9.4 -30.6 7Z', { fill: '#9d9c9c', hint: 'head-shade' }), f.outline('M-29 5.4C-26 8 -22 8.8 -18 8.8', { stroke: WHITE, width: 1.5, hint: 'head-shine' }))
const spoon = f.window('yoghurt-line', f.group('line', { move: wet }, f.outline('M-60 -160H220V57H88C82 60 66 60 60 57H-60Z', { fill: WHITE, hint: 'above' })), f.group('spoon-move', { move: way.map((k) => [k[0], k[1], k[2], k[4] ?? 'glide']) }, f.group('spoon-turn', { pivot: [73, 60], turn: way.map((k) => [k[0], k[3], k[4] ?? 'glide']) }, handle, f.group('head', { fade: [[0, 0, 'hold'], [53, 1, 'hold'], [84, 0, 'hold'], [100, 0]] }, head))))
// --- the body of the yoghurt: domed, a little higher than the rim behind it
const body = f.outline('M11 56C11 48 20 45.5 30 44C50 41.4 80 41.2 100 44C110 45.5 118 48 118 56C118 70 11 70 11 56Z', { fill: WHITE, hint: 'body' })
const inside = f.window('bowl', f.outline('M-60 -160H220V38H117.2V54.7C117 60.5 96 64.9 64.5 64.8C33 64.7 12.5 60 11.8 54.1V38H-60Z', { fill: WHITE, hint: 'bowl-room' }), [body, spiral, far, peak, spoon, near])
const rock = [[0, 0], [10, 0], [15, 1.6], [21, -1.8], [35, 1.2], [42, 2], [50, -.6], [58, 1.8], [66, 2.4, 'rise'], [70, -2], [76, 1.2], [85, 0], [100, 0]], sway = [[0, 0, 0], [15, 0, 0], [22, -2.4, 0], [40, 2.4, 0], [52, 0, 0], [100, 0, 0]]
f.save(f.group('camera', { pivot: [64, 115], size: [[0, 1, 1], [12, 1, 1], [24, .9, .9], [50, .9, .9], [62, .8, .8], [76, .8, .8], [86, 1, 1], [100, 1, 1]] }, f.group('sway', { move: sway }, f.group('rock', { pivot: [64, 114], turn: rock }, f.group('sink', { pivot: [64, 115], size: [[0, 1, 1], [50, 1, 1], press(55, .965, 'rise'), press(65, 1.03, 'rise'), press(70, .97), press(80, .985, 'rise'), [90, 1, 1], [100, 1, 1]] }, f.part([0, 2, 3]), inside)))))
