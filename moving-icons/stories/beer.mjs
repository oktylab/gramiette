import { readFileSync, writeFileSync } from 'node:fs'; import { food } from '../tools/stage.mjs'; import { cubic } from '../tools/cubic.mjs'
const LAST = 87, on = (t) => (t / LAST) * 100 // every moment below is a picture, 30 a second
const f = food('beer', { seconds: LAST / 30, story: 'The beer is drunk down in three gulps, its foam rides down on it and leaves its lace on the glass; then fresh beer shoots up, the head swells high over the rim, sinks back, and one drip creeps down the glass.' })
const r1 = (z) => Math.round(z * 10) / 10, smooth = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x) }
const ease = { even: (x) => x, glide: smooth, rise: (x) => 1 - (1 - x) ** 2, fall: (x) => x ** 2 }
const track = (l) => (t) => { let i = 1; while (i < l.length - 1 && t > l[i][0]) i++; const [a, v, e] = l[i-1], [b, w] = l[i]; return v + (w - v) * ease[e ?? 'glide'](Math.min(1, Math.max(0, (t - a) / (b - a)))) }

// ---- the act, in tracks: [picture, value, how it goes on]
// how far the mug leans to the drinker, and how the beer lies in it: level to the world, a little late, rocking after each gulp
const lean = track([[0, 0], [4, 0], [8, 1.2], [16, -7], [20, -6], [28, -11], [31, -10], [40, -15], [43, -14.5], [49, 0, 'rise'], [51, .9], [53, 0], [LAST, 0]])
const slope = track([[0, 0], [6, 0], [10, -.03], [17, .15], [21, .08], [29, .22], [32, .15], [41, .28], [44, .24], [50, -.1], [54, .07], [58, -.07], [62, .06], [66, -.02], [70, 0], [LAST, 0]])
// L: where the beer ends at the wall. F: the line the foam lies on. While the foam is in the glass, the band between the two is foam seen through it
const L = track([[0, 44.4], [7, 44.4], [16, 60], [20, 60], [28, 78], [31, 78], [40, 98.5], [51, 98.5], [54, 97, 'fall'], [62, 60, 'even'], [66, 45, 'rise'], [69, 42.6], [76, 44.4], [LAST, 44.4]])
const F = track([[0, 29.3], [6, 29.3], [10, 33.6, 'even'], [16, 53], [20, 53], [28, 73], [31, 73], [40, 95.5], [51, 95.5], [54, 93, 'fall'], [62, 46, 'even'], [64.5, 33.6, 'rise'], [69, 28.3], [75, 29.7], [80, 29.3], [LAST, 29.3]])
const wide = track([[0, 1], [6, 1], [10, .79], [13, .845], [40, .845], [62, .845], [64.5, .79], [70, 1.13], [77, .965], [81, 1], [LAST, 1]])
const under = track([[0, 1], [6, 1], [10, .33], [15, .5], [62, .5], [64.5, .33, 'rise'], [67.5, 1.14], [76, 1], [LAST, 1]])
const drip = track([[0, 1], [5, 1], [9, 0], [69, 0, 'fall'], [75, .8, 'rise'], [83, 1], [LAST, 1]])
// how high the foam stands: left lump, middle, right lump, each in its own time
const lump = [
  track([[0, 1], [5, 1], [10, .4], [16, .25], [40, .16], [52, .16], [60, .36], [64, .5], [72, 1.16], [79, .97], [83, 1], [LAST, 1]]),
  track([[0, 1], [4, 1], [7, .93], [10, .36], [16, .25], [40, .16], [52, .16], [60, .36], [64, .42], [70, 1.09], [77, .93], [83, 1], [LAST, 1]]),
  track([[0, 1], [5, 1], [10, .45], [16, .25], [40, .16], [52, .16], [60, .36], [63, .5], [68, 1.3], [75, .94], [81, 1], [LAST, 1]])]
const INTO = 10, OUT = 64.5 // here the foam passes the rim: at these moments it lies wholly in the open mouth

// ---- the inside of the glass: how wide it is at each height
const inner = f.parts[6].d[0].v
const half = (y) => { if (y < 90) return 29.8; let best = 0; for (const k of [18]) for (let t = 0; t <= 1; t += .002) { const c = (j) => (1-t)**3 * inner[k+j] + 3*t*(1-t)**2 * inner[k+2+j] + 3*t*t*(1-t) * inner[k+4+j] + t**3 * inner[k+6+j]; if (c(1) >= y) best = Math.max(best, c(0) - 59.1) } return best }

// ---- the foam: Google's outline, taken through one soft change of place, width and height
const swap = (d, k0, pts) => { const v = [...d]; pts.forEach((p, i) => { v[k0 + i] = p }); return v } // k0: the first number that is replaced
const tan = f.parts[17].d[0].v, white = f.parts[18].d[0].v
// the same foam without its drip: from anchor 2 to 6 of the outline, from anchor 4 to 8 of the white
const plainTan = swap(tan, 2 * 6 + 2, [34.4, 38, 36, 38.7, 38, 39.3, 40, 39.9, 42.4, 40.4, 44.5, 40.8, 46.6, 41.1, 49, 41.3, 51, 41.4, 53, 41.5, 54.6, 41.5]), plainWhite = swap(white, 4 * 6 + 2, [38, 34.9, 40, 35.6, 42, 36.1, 43.4, 36.4, 45, 36.6, 46.5, 36.8, 48.2, 37, 50.2, 37, 51.9, 37, 56, 37, 60, 36.6])
const bell = (x, a, b) => smooth((x - a) / (b - a))
const head = (own, plain, up, down) => (t) => { const d = drip(t), out = [], F_ = F(t), s = slope(t), k = lump.map((l) => l(t)), kd = under(t), inside = t > INTO && t < OUT, sx = inside ? wide(t) * half(F_ + 2) / 29.8 : wide(t)
  for (let i = 0; i < own.length; i += 2) { const x = own[i] * d + plain[i] * (1 - d), y = own[i+1] * d + plain[i+1] * (1 - d), a = bell(x, 36, 50), b = bell(x, 76, 86), ku = k[0] * (1 - a) + k[1] * (a - b) + k[2] * b, X = 59.1 + (x - 59.1) * sx, h = 29.3 - y, flat = 1 - Math.min(1, Math.max(0, h > 0 ? ku : kd))
    out.push(r1(X), r1(F_ - h * (h > 0 ? ku * (1 - up * flat) : kd * (1 - down * flat)) + s * (X - 59.1))) } return out }
const headTan = head(tan, plainTan, 0, 0), headWhite = head(white, plainWhite, .22, .0)

// ---- the beer's edge: Google's line, tipped
const back = (v) => { const o = []; for (let i = v.length - 2; i >= 0; i -= 2) o.push(v[i], v[i+1]); return o }
const right0 = back(inner.slice(inner.length - 8)) // the middle to the right wall
const edge = [...back(inner.slice(0, 8)), ...right0.slice(2)] // from the left wall to the right one
const surface = (t) => { const l = L(t) - 44.4, s = slope(t), o = []; for (let i = 0; i < edge.length; i += 2) o.push(r1(edge[i]), r1(edge[i+1] + l + s * (edge[i] - 59.1))); return o }
const straight = (v, x, y) => { const a = v.at(-2), b = v.at(-1); return [...v, r1(a + (x - a) / 3), r1(b + (y - b) / 3), r1(x - (x - a) / 3), r1(y - (y - b) / 3), x, r1(y)] }
const beerAt = (t) => { const v = surface(t); return [...v, 130, 200, -12, 200, v[0], v[1]] }
const bandAt = (t) => { const F_ = Math.max(35.5, F(t) - .5), s = slope(t); return straight(straight(surface(t), 89.6, F_ + s * 30.5), 28.8, F_ - s * 30.5) }

// ---- shapes that move: the same number of points at every moment
const list = (v) => { let i = -2; return () => { i = (i + 2) % v.length; return [v[i], v[i+1]] } }
const steps = [0, 4, 5.5, 7, 8, 9, 10, 12, 14, 16, 20, 28, 31, 40, 44, 47, 50, 52, 54, 56, 59, 62, 63.5, 64.5, 65.7, 67, 68.3, 70, 72, 74, 76, 79, 83, LAST]
const moving = (at, hint, draw, i) => { const d = [{ v: at(0), closed: true }], shape = steps.map((t) => [on(t), list(at(t)), t === 20 || t === 31 ? 'glide' : 'even']); if (i === undefined) return f.outline(d, { fill: draw, hint, shape }); f.parts[i].d = d; return f.part(i, { hint, shape }) }

// ---- the glass
const body = (() => { const v = [...f.parts[0].d[0].v]; v.splice(4 * 6 + 2, 4, 78, 25.4, 38, 25.3); return [{ v, closed: true }, f.parts[0].d[1]] })()
const cavity = 'M29.5 34L29.2 90.63C29.31 94.52 34.12 110.09 58.96 109.86C83.8 109.63 88.95 94.18 88.95 90.17L88.9 34L88.9 -20L29.5 -20Z'
const hollow = 'M29.5 35C34 39.4 46 41 59 41C72 41 84 39.400 88.9 35L88.95 90.17C88.95 94.18 83.8 109.63 58.96 109.86C34.12 110.09 29.31 94.52 29.2 90.63Z'
const arcs = { mouth: f.oval(59, 33.5, 28.8, 5), ring: f.oval(59, 33.7, 30.8, 6.6) }
const lip = 'M28.2 33.7C28.2 37.3 42 40.3 59 40.3C76 40.3 89.8 37.300 89.8 33.7L87.8 33.500C87.8 36.3 74.9 38.5 59 38.500C43.1 38.5 30.2 36.3 30.2 33.5Z'
// ---- the lace: what the foam leaves on the wall at each stop, thick at the wall and running out over the back; it sags a little while it hangs
const through = (p) => { const n = p.length, v = [...p[0]]; for (let i = 0; i < n; i++) { const a = p[(i + n - 1) % n], b = p[i], c = p[(i + 1) % n], d = p[(i + 2) % n]; v.push(r1(b[0] + (c[0] - a[0]) / 6), r1(b[1] + (c[1] - a[1]) / 6), r1(c[0] - (d[0] - b[0]) / 6), r1(c[1] - (d[1] - b[1]) / 6), ...c) } return [{ v, closed: true }] }
const LACE = [
  { top: 46, from: 15, drawn: [[26, 47.4], [34, 46.8], [43, 45.8], [51, 45.4], [59, 45.8], [64.4, 47], [65.4, 49.2], [63, 50.8], [59.4, 50.2], [57.6, 51.6], [57.4, 54.2], [55, 55.6], [52.6, 54], [51.8, 51.6], [49.4, 51.600], [48.4, 54.4], [48.4, 59.4], [46, 61.8], [43.2, 59.6], [42.8, 55.2], [40.4, 53.6], [36, 55.4], [31, 57.4], [26, 57]], holes: [[45.2, 50, 1.5, 1.9]] },
  { top: 62, from: 25, drawn: [[92, 66], [84, 64.2], [76, 62.8], [68, 62], [61.4, 62.2], [57.4, 63.6], [57.2, 66], [60, 67.4], [63.4, 66.8], [65, 68.6], [66.4, 70.8], [69, 70.600], [70.2, 68.400], [72.6, 68.2], [74, 70.4], [74, 76.8], [76.4, 79.6], [79.4, 77.6], [79.8, 73.4], [82, 71.8], [86, 73.4], [92, 75]], holes: [[77.6, 67.6, 1.9, 1.5], [83.6, 67.9, 1.1, 1.3]] },
  { top: 79, from: 34, drawn: [[26, 79], [33, 79.4], [40, 79], [47, 78.6], [51.4, 79.8], [51.4, 82], [48, 83.2], [45.4, 83.6], [44.8, 86.4], [42.4, 88], [40, 86.4], [39, 84.4], [35, 85.4], [26, 88]], holes: [] }]
const lace = LACE.map((l) => f.group('lace', { pivot: [59, l.top], size: [[0, 1, .9], [on(l.from), 1, .9, 'rise'], [on(60), 1, 1.12, 'hold'], [on(72), 1, .9], [100, 1, .9]] }, f.outline([...through(l.drawn), ...l.holes.map(([x, y, a, b]) => cubic(`M${x} ${y - b}C${x - a * 1.3} ${y - b} ${x - a * 1.1} ${y + b * .7} ${x - a * .2} ${y + b}C${x + a} ${y + b * 1.1} ${x + a * 1.2} ${y - b * .9} ${x} ${y - b}Z`)[0])], { fill: '#fadfb1', hint: 'lace' })))

// ---- the bubbles: they rise all the time, slip behind the foam, wait under the bottom until fresh beer comes, and race up in it
const middle = (x) => 5.9 * (1 - ((x - 59) / 30) ** 2)
const bubbles = [[11, 51.5, 2], [12, 53.5, .5], [13, 56, 3.5], [14, 52.5, 6], [15, 55, 2.8], [16, 57.5, 5]].map(([i, first, wait], n) => { const b = f.parts[i].box, slow = .7, hid = (y, t) => y < (L(t) * .62 + F(t) * .38) + middle(b.cx) + slope(t) * (b.cx - 59), low = 116 - b.cy
  let t1 = 0; while (!hid(b.cy - slow * t1, t1)) t1 += .25
  let t2 = first; const fast = 4.6 + (n % 3) * .8; while (!hid(116 - fast * (t2 - first), t2)) t2 += .25
  const second = t2 + wait, calm = 80 + (n % 3) * 1.5, side = [1.4, -1.8, -1.2, 1.3, 1.7, -.8][n], away = [15, -9, 19, 1, -20, 16][n]
  return f.group('bubble', { move: [[0, 0, 0, 'even'], [on(t1), side * .6, -slow * t1, 'hold'], [on(t1 + .5), away, low, 'hold'], [on(first), away, low, 'even'], [on(t2), away + side, 116 - fast * (t2 - first) - b.cy, 'hold'], [on(t2 + .5), -side, low, 'hold'], [on(second), -side, low, 'rise'], [on(calm), side * .5, slow * (LAST - calm), 'even'], [100, 0, 0]] }, f.part(i)) })
const foam = [moving(headTan, 'foam', '#fadfb1'), moving(headWhite, 'foam-white', '#ffffff')].join('')
const clip = (hint, ...kids) => f.window(hint, f.outline(cavity, { fill: '#ffffff', hint: 'cavity' }), kids)
f.parts[6].fill = 'url(#SVGID_1_)'
const PIVOT = [27, 121], beats = [0, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 31, 34, 37, 40, 43, 45, 47, 49, 51, 53, LAST]
f.save(f.group('mug', { pivot: PIVOT, turn: beats.map((t) => [on(t), lean(t), 'even']) },
  f.outline(body, { fill: '#ffffff', opacity: .5, hint: 'glass' }), f.outline(body, { fill: '#e0e0e0', opacity: .7, hint: 'glass' }), f.part([2, 3, 5]),
  f.outline(hollow, { fill: '#dcdedf', hint: 'hollow' }), f.outline(arcs.ring, { fill: '#ffffff', hint: 'ring' }), f.outline(arcs.mouth, { fill: '#bdbfc0', hint: 'mouth' }),
  clip('glass', lace, moving(beerAt, 'beer', '', 6), bubbles, moving(bandAt, 'band', '#ebc990'), foam),
  f.outline(lip, { fill: '#ffffff', hint: 'lip' }), f.range(7, 10),
  f.group('over', { fade: [[0, 1, 'hold'], [on(INTO), 0, 'hold'], [on(OUT), 1, 'hold'], [100, 1]] }, foam), f.part(19)))

// moments that say the same are written once
const file = new URL('../raw/beer.svg', import.meta.url).pathname, once = readFileSync(file, 'utf8').replace(/(@keyframes [\w-]+ \{\n)([\s\S]*?)(\n\})/g, (_, a, b, c) => { const says = new Map(); for (const l of b.split('\n')) { const [, at, what] = /^([^{]+) (\{.*)$/.exec(l); says.set(what, [...(says.get(what) ?? []), at]) } return a + [...says].map(([what, at]) => `${at.join(', ')} ${what}`).join('\n') + c })
writeFileSync(file, once); console.log(once.length, 'bytes')
