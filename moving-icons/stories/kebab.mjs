import { food, scatter } from '../tools/stage.mjs'; import { bend } from '../tools/cubic.mjs'
const f = food('kebab', { seconds: 3.2, story: 'Squeezed until it bursts, the flatbread spits out an onion ring, a tomato slice and a second ring, catches them one after another and folds itself shut round them.' })
f.parts[0].fill = 'url(#SVGID_1_)'
const r1 = ([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10]
f.parts.forEach((p) => { p.d = bend(p.d, (x, y) => r1([x, y])) })
// a rest needs no curve
const lean = (l) => l?.map((k, i) => (l[i + 1] && k.slice(1).filter((v) => typeof v === 'number').join() === l[i + 1].slice(1).filter((v) => typeof v === 'number').join() ? [...k.filter((v) => typeof v === 'number'), 'even'] : k)), group = f.group
f.group = (hint, o = {}, ...kids) => group(hint, { ...o, ...(o.move && { move: lean(o.move) }), ...(o.turn && { turn: lean(o.turn) }), ...(o.size && { size: lean(o.size) }) }, ...kids)
// along the opening (u) and out of it (v)
const C = [54, 57], U = [.837, -.547], N = [-.547, -.837], uv = (x, y) => [(x - C[0]) * U[0] + (y - C[1]) * U[1], (x - C[0]) * N[0] + (y - C[1]) * N[1]], xy = (u, v) => [C[0] + u * U[0] + v * N[0], C[1] + u * U[1] + v * N[1]]
const soft = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t) }
// the front of the pocket: a > 0 gapes, a < 0 folds up over the filling
const gape = (a) => (x, y) => { const [u, v] = uv(x, y), b = Math.cos(Math.max(-1, Math.min(1, (u + 4) / 56)) * Math.PI / 2) ** 1.6, w = soft((v + 58) / 58); return r1(xy(u, v - a * b * w)) }
const mouth = [[0, gape(0)], [7, gape(0)], [18, gape(-5), 'rise'], [23, gape(22)], [32, gape(17)], [59, gape(20), 'rise'], [74, gape(-14)], [81, gape(3)], [89, gape(0)], [100, gape(0)]]
const ride = (x, y) => mouth.map(([at, g, c]) => { const [a, b] = g(x, y), [p, q] = gape(0)(x, y); return [at, a - p, b - q, c] })
const front = 'M4.6 79.2C5 81.6 15.8 113 45.3 121C74.7 129 100.4 115.8 109 105.6C119 93.7 125.2 77.4 124.1 60.7C122.9 40 111 27 99.5 19.5C97 26 94 34 86 44.5C76 57 60 67.5 47 73C33 79 12 83 4.6 79.2Z'
const slice = (cx, cy, r) => [f.dot(cx, cy, r, '#ff2422', 'slice'), f.dot(cx, cy, r * .82, '#db0d28', 'slice'), ...[-52, 20, 92, 146, 208].map((a) => f.group('cell', { place: [cx, cy, a, r / 20] }, f.outline('M3 0C6 -5 11 -7 13 -4.6C15 -2 15 2.6 13 5.2C11 7.4 6 4.6 3 0Z', { fill: '#ff6362', hint: 'cell' }), f.dot(11.4, -2.2, 1.7, '#f2a65d', 'seed'), f.dot(10.4, 2.8, 1.7, '#f2a65d', 'seed')))]
const ring = (cx, cy, r, w) => [f.outline(f.oval(cx, cy, r, r), { stroke: '#d45b89', width: w, hint: 'ring' }), f.outline(f.oval(cx, cy, r - w * .92, r - w * .92), { stroke: '#fefef6', width: w, hint: 'ring' })]
const rim = (cx, cy, r, w) => f.outline(f.oval(cx, cy, r - w * .5, r - w * .5), { stroke: '#a63d69', width: w * 1.76, hint: 'ring-side' })
// spat out, falls back deep into the pocket and is pushed up to its place; whole: the piece as it is once nothing hides it
const spit = (hint, { at, land, high, side, spin = 0, coin = 0, grow = 1.15, pivot, dip = 10 }, whole, own, back) => {
  const top = (at + land) / 2, n = coin * 4, size = [[0, 1, 1], [at, 1, 1, 'even']], slip = [[0, 0, 0], [at, 0, 0]], from = at + 2, to = land - 3
  if (coin) { for (let i = 1; i < n; i++) { const a = i * Math.PI / 2 / 1, t = +(from + (to - from) * i / n).toFixed(1), g = 1 + (grow - 1) * Math.sin(Math.PI * i / n); size.push([t, (i % 2 ? .2 : 1) * g, g, i % 2 ? 'rise' : 'fall']); slip.push([t, i % 2 ? (i % 4 === 1 ? 3 : -3) : 0, 0, i % 2 ? 'fall' : 'rise']) } size.push([to, 1, 1], [100, 1, 1]); slip.push([to, 0, 0], [100, 0, 0]) }
  else size.splice(1, 1, [at - 3, 1.05, .93, 'rise'], [at + 3, .88, 1.16], [top, grow, grow, 'fall'], [land, 1.06, .94, 'rise'], [land + 6, 1, 1], [100, 1, 1])
  const seen = [[0, 0, 'hold'], [18, 1, 'hold'], [75, 0, 'hold'], [100, 0]], hid = [[0, 1, 'hold'], [18, 0, 'hold'], [75, 1, 'hold'], [100, 1]]
  return f.group(hint + '-side', { move: [[0, 0, 0], [at, 0, 0, 'even'], [top, side, 0, 'even'], [land, 0, 0], [100, 0, 0]] }, f.group(hint + '-fly', { move: [[0, 0, 0], [6, 0, 0], [at, 1, 4, 'rise'], [top, 0, -high, 'fall'], [land, 2, dip, 'rise'], [land + 7, 0, -2], [land + 13, 0, 0], [100, 0, 0]] },
    f.group(hint + '-turn', { pivot, turn: [[0, 0], [at, 0, 'even'], [land, coin ? spin : 360 * spin], ...(coin ? [[land + 5, 0], [100, 0]] : [[100, 360 * spin]])] }, f.group('own', { fade: hid }, own), f.group('whole', { fade: seen }, back ? f.group(hint + '-slip', { move: slip }, f.group(hint, { pivot, size }, back)) : '', f.group(hint, { pivot, size }, whole))))) }
// the salad is rooted in the pocket: it shoots up, whips and sinks back
const leaf = (tall, sway, curl = 0) => (x, y) => { const h = Math.max(0, 78 - y - (x - 8) * .5) / 60; return r1([x + sway * h * h + curl * Math.sin(h * 5) * h, y - (tall - 1) * h * 60 * (.75 + .25 * Math.sin(x / 9))]) }
const salad = [[0, leaf(1, 0)], [8, leaf(1, 0)], [18, leaf(.93, 2), 'rise'], [24, leaf(1.24, -7, 3)], [33, leaf(1.04, 9, -4)], [68, leaf(.92, 0)], [80, leaf(1.03, -1)], [88, leaf(1, 0)], [100, leaf(1, 0)]]
// what stays in the pocket is shaken, each piece in its own time
const shake = (hint, late, up, side, turn, pivot, ...kids) => f.group(hint, { pivot, move: [[0, 0, 0], [8, 0, 0], [17 + late, 0, 2, 'rise'], [23 + late, side, -up, 'fall'], [31 + late, 0, 1], [38 + late, 0, 0], [58 + late, 0, 0], [61 + late, 0, 3, 'rise'], [66 + late, 0, 0], [74, 0, 5, 'rise'], [81, 0, -1], [89, 0, 0], [100, 0, 0]], turn: [[0, 0], [17 + late, 0, 'rise'], [23 + late, turn], [31 + late, -turn * .5], [38 + late, 0], [100, 0]] }, kids)
const bits = [[74, 40, 42, -40, 26]].map(([x, y, dx, dy, last], i) => scatter(f, 'bit', { at: 19 + i * 1.6, last, x, y, to: [dx, dy], drop: 110, spin: i ? 1 : -1, shape: f.outline(`M${x - 6} ${y}C${x - 5} ${y - 6} ${x - 1} ${y - 5} ${x} ${y - 4}C${x + 3} ${y - 7} ${x + 7} ${y - 2} ${x + 6} ${y + 2}C${x + 2} ${y + 2} ${x} ${y + 6} ${x - 6} ${y}Z`, { fill: '#82bf42', hint: 'bit' }) }))
const open = [[0, 0, 'hold'], [17, 1, 'hold'], [81, 0, 'hold'], [100, 0]]
const all = [
  f.part(0), f.outline('M7 80C2 58 34 14 97 18C104 40 60 96 24 92C12 90 8 84 7 80Z', { fill: '#a46e40', hint: 'inside', fade: open }),
  shake('left', .8, 4, -2, -5, [30, 60], f.outline(f.oval(23, 33.4, 13, 16.6), { fill: '#ff2422', hint: 'slice' }), f.outline(f.oval(23, 34.4, 11, 13.4), { fill: '#db0d28', hint: 'slice' }), f.range(6, 12)),
  shake('meat', 1.8, 6, 1, 4, [36, 50], f.part([13, 14])),
  shake('left', .8, 4, -2, -5, [36, 72], f.part([15, 16, 17])),
  f.outline('M8.6 79C24 50 66 30 84 40C86 70 60 92 30 92C14 92 8 86 8.6 79Z', { fill: '#689f38', hint: 'deep', fade: open }),
  f.part(18, { shape: salad }),
  shake('meat', 1.8, 6, 1, 4, [57, 52], f.part([19, 20])),
  shake('meat', 1.8, 6, 1, 4, [84, 56], f.part([26, 27])),
  spit('ring', { at: 24, land: 65, high: 54, side: -13, coin: 2, spin: 24, grow: 1.12, pivot: [47, 43] }, ring(47, 43, 17.4, 3.9), f.part([22, 23]), rim(47, 43, 17.4, 3.9)),
  spit('small-ring', { at: 20.5, land: 47, high: 34, side: -26, coin: 1, spin: -20, grow: 1.05, pivot: [33, 56] }, ring(33, 56, 14.2, 3.4), f.part([24, 25]), rim(33, 56, 14.2, 3.4)),
  shake('meat', 1.8, 6, 1, 4, [84, 56], f.part([28, 29])),
  spit('tomato', { at: 18.5, land: 56, high: 46, side: 22, spin: 1, grow: 1.2, pivot: [60, 62], dip: 14 }, slice(60, 62, 20.4), f.part([21, 30, 31, 32, 33, 34, 35, 36])),
  f.outline(front, { fill: 'url(#kebab-light-1)', hint: 'front', shape: mouth }), f.part([4, 5]), f.group('spots', { move: ride(78, 72) }, f.part([2, 3])), f.group('spot', { move: ride(108, 45) }, f.part(1)), f.part(37, { shape: mouth }), bits]
const A = -33.2, squeezed = [[0, 1, 1], [6, 1, 1], [12, .9, 1.06], [14.5, .93, 1.05], [18, .84, 1.1, 'rise'], [22, 1.07, .94], [29, .98, 1.02], [46, 1, 1, 'rise'], [49, 1.02, .98], [56, 1, 1, 'rise'], [59, 1.03, .96], [65, 1, 1], [74, .93, 1.06], [81, 1.03, .98], [89, 1, 1], [100, 1, 1]]
// the camera goes back for the act, so that nothing leaves the frame
f.save(f.group('camera', { pivot: [64, 122], size: [[0, 1, 1], [19, 1, 1], [32, .84, .84], [53, .84, .84], [66, 1, 1], [100, 1, 1]] }, f.group('rock', { pivot: [66, 122], turn: [[0, 0], [7, 0], [16, 5, 'rise'], [21, -7], [30, 3], [44, 0], [48, -4], [55, 1], [59, 4], [72, -5], [81, 2.4], [88, -.8], [94, 0], [100, 0]], move: [[0, 0, 0], [12, 0, 0], [18, 0, 3, 'rise'], [22, 0, 8], [31, 0, 5], [57, 0, 5, 'rise'], [60, 0, 8], [67, 0, 7, 'rise'], [74, 0, -5, 'fall'], [80, 0, 1], [86, 0, 0], [100, 0, 0]] },
  f.group('tilt', { place: [0, 0, A] }, f.group('squeeze', { pivot: [18, 90], size: squeezed }, f.group('upright', { place: [0, 0, -A] }, all))))))
