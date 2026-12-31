import { readFileSync, writeFileSync } from 'node:fs'; import { food, curves } from '../tools/stage.mjs'
import { cubic, bend } from '../tools/cubic.mjs'
const N = 96 // pictures in the loop, at 30 a second; every moment below is a picture
const f = food('sandwich', { seconds: N / 30, story: 'Pressed down and cut from corner to corner, the front half slides off towards you and bares the layers, the other half follows; then a new one is built from above, slice, ham, lettuce, tomatoes and cheese, until the lid lands and pushes it all out at the sides.' })
Object.assign(curves, { drop: 'cubic-bezier(0.45, 0.1, 0.8, 0.55)', brake: 'cubic-bezier(0.15, 0.6, 0.5, 1)', go: 'cubic-bezier(0.5, 0, 0.9, 0.5)' })
const T0 = (m) => +((m / N) * 100).toFixed(2), time = (l) => l.map((k) => [T0(k[0]), ...k.slice(1)])
const CRUST = '#e38211', SIDE = '#d46f1e', CRUMB = '#fadfb1', HAM = '#ec8b7a', HAMD = '#d45e51', LEAF = '#b7d019', LEAFD = '#96a819', RED = '#dc0d2a', FLESH = '#ff4b3e', CELL = '#ff8d78', CHEESE = '#fedf64', CHEESED = '#f2b83e'
const tenth = (x) => Math.round(x * 10) / 10, neat = (d) => bend(typeof d === 'string' ? cubic(d) : d, (x, y) => [tenth(x), tenth(y)])
f.parts.forEach((p) => { p.d = neat(p.d) })
const draw = (d, fill, hint, more) => f.outline(neat(d), { fill, hint, ...more })
const P = f.parts.map((p) => p.d)

// ---- cutting an outline along the line y = edge(x) + h : exact, no mask. side 1 keeps what lies in front (below), -1 what lies behind
const edge = (x) => 51.63 - .1826 * x
const half = (d, h, side) => {
  const over = (x, y) => side * (y - edge(x) - h), out = []
  for (const p of typeof d === 'string' ? cubic(d) : d) { const v = p.v, segs = []; for (let i = 2; i < v.length; i += 6) segs.push([v[i - 2], v[i - 1], ...v.slice(i, i + 6)])
    const e = v.slice(-2); if (Math.hypot(e[0] - v[0], e[1] - v[1]) > .01) segs.push([...e, ...e, v[0], v[1], v[0], v[1]])
    const mix = (a, b, t) => a + (b - a) * t, split = (s, t) => { const q = [0, 1, 2, 3].map((i) => [s[i * 2], s[i * 2 + 1]]), m = (a, b) => [mix(a[0], b[0], t), mix(a[1], b[1], t)], a = m(q[0], q[1]), b = m(q[1], q[2]), c = m(q[2], q[3]), x = m(a, b), y = m(b, c), z = m(x, y); return [[...q[0], ...a, ...x, ...z], [...z, ...y, ...c, ...q[3]]] }
    const at = (s, t) => { const u = 1 - t, w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; return over(w.reduce((a, c, i) => a + c * s[i * 2], 0), w.reduce((a, c, i) => a + c * s[i * 2 + 1], 0)) }
    const bits = []; for (const s of segs) { let rest = s, from = 0; const cuts = []; for (let i = 0; i < 40; i++) if (at(s, i / 40) * at(s, (i + 1) / 40) < 0) { let lo = i / 40, hi = (i + 1) / 40; for (let k = 0; k < 24; k++) { const mid = (lo + hi) / 2; at(s, lo) * at(s, mid) <= 0 ? (hi = mid) : (lo = mid) } cuts.push(lo) }
      for (const t of cuts) { const [a, b] = split(rest, (t - from) / (1 - from)); bits.push(a); rest = b; from = t } bits.push(rest) }
    const keep = bits.filter((s) => at(s, .5) > 0); if (!keep.length) continue
    const r = [...keep[0].slice(0, 2)]; keep.forEach((s, i) => { const a = r.slice(-2); if (i && Math.hypot(a[0] - s[0], a[1] - s[1]) > .05) r.push(...a, s[0], s[1], s[0], s[1]); r.push(...s.slice(2)) }); out.push({ v: r, closed: true }) }
  return out }

// ---- the six layers, each whole, back to front; where Google shows them they are Google's outlines
const front = (i, a, b) => { const v = P[i][0].v, s = []; for (let k = 2 + a * 6; k < 2 + b * 6; k += 6) s.push('C' + v.slice(k, k + 6).map((x) => x.toFixed(2)).join(' ')); return s.join('') }
const lowRim = 'M9.1 86C9.1 82.6 9.8 81 11 79.8C18 73.2 26.8 65.8 30.6 62.7C34.2 60 50.2 48.3 52.7 47.8C55.2 47.4 76.5 51.5 83.7 53.2C90.9 54.8 111.4 60.2 115.3 61.7C118.6 63 119.9 64.2 120.6 67.2L114 76L60 96L16 92Z'
const lowTop = `M18.18 92.45${front(2, 0, 4)}C112.8 74.9 119.1 69.1 119.3 67.7C118.6 63.9 92.3 57.9 81 55.3C70.7 52.9 55.6 49.6 53.1 50.1C50.4 50.6 34.6 63 30.2 66.5C25.7 70.1 17.4 77 13.6 80.2C12.6 81 12.2 83.6 11.83 83.95C10.53 84.81 12.02 90.1 18.18 92.45Z`
const lowSide = `M120.83 78.78${front(0, 0, 3)}C72.6 102 73 91 73.3 80C89 75.4 104 70.8 119.6 66${front(0, 5, 7)}Z`
const hamTop = `M14.8 74.7${front(3, 0, 6)}C112.4 71.8 116.6 67.8 117.4 65.4C118.2 62.8 116 61.8 113 61C109 60 105 59.2 101 57.6C94 54.9 88 56 80 53C72 50.2 61 48.6 56 50.2C50 52.2 44 59.4 36 62.8C29 65.8 22 71.5 14.8 74.7Z`
const leafTop = `M12.67 57.58${front(6, 0, 27)}C119.5 52.2 113 52.4 108 49.8C102 46.6 96.5 47.6 90 45C83.5 42.4 77 44.6 71 42C64 39 58 42.6 52 42.2C45 41.8 42 47.6 35 49.6C27 52 23.5 55.4 12.67 57.58Z`
const cheeseTop = `M21.96 67.06C22 67.1 29.9 77.5 33 77.8C36.1 78.1 47 75.6 51.6 75C55 74.6 58.5 76.8 61.15 78.92${front(15, 0, 5)}C119.9 42.4 117.6 40.9 114 40C98 36.2 78 31.6 62 28.8C59.6 28.4 57.6 28.8 55.6 30.4C44 40.2 32 52 21.6 64.2C20.8 65.2 21.1 66 21.96 67.06Z`
const slices = [[66, 50.5, 16, 8.4, .5], [107, 48.2, 15.5, 8, 2.1, 11], [29.2, 65, 15.2, 7.7, 3.4, 13], [82, 75, 14.6, 7.8, 5.2, 10], [54, 74.9, 16.9, 8.5, 1.2, 12]]
const oval = f.oval
const disc = ([x, y, a, b]) => { const w = (n) => n.toFixed(2), q = .5523, z = 2.7; return `M${w(x - a)} ${w(y)}C${w(x - a)} ${w(y - b * q)} ${w(x - a * q)} ${w(y - b)} ${w(x)} ${w(y - b)}C${w(x + a * q)} ${w(y - b)} ${w(x + a)} ${w(y - b * q)} ${w(x + a)} ${w(y)}L${w(x + a)} ${w(y + z)}C${w(x + a)} ${w(y + z + b * q)} ${w(x + a * q)} ${w(y + z + b)} ${w(x)} ${w(y + z + b)}C${w(x - a * q)} ${w(y + z + b)} ${w(x - a)} ${w(y + z + b * q)} ${w(x - a)} ${w(y + z)}Z` }
// the chambers of a slice: five soft wedges round a middle that is not quite the middle, no two alike
const wedges = ([x, y, a, b, turn]) => { let s = '', t = turn; const wide = [1.12, .9, 1.22, .8, 1]; for (const w of wide) { const at = (r, q) => [x + .6 + a * r * Math.cos(q), y + .2 + b * r * Math.sin(q)].map((n) => n.toFixed(2)).join(' '), p = t + .1, e = t + w + .02; s += `M${at(.24, (p + e) / 2)}C${at(.28, p + .12)} ${at(.58, p)} ${at(.72, p + .03)}C${at(.88, p + .12)} ${at(.88, e - .12)} ${at(.72, e - .03)}C${at(.58, e)} ${at(.28, e - .12)} ${at(.24, (p + e) / 2)}Z`; t += w + .248 } return s }
const slice = (s) => [draw(disc(s), RED, 'skin'), s[5] ? draw(P[s[5]], RED, 'skin') : '', draw(oval(s[0], s[1], s[2] - .2, s[3]), FLESH, 'flesh'), draw(wedges(s), CELL, 'cell')]
const veins = 'M20 61.5C40 60 62 57.6 84 55.4C96 54.4 106 55 114 57.4C105 56.6 96 56.6 85 57.8C62 60.4 40 62.4 20 61.5ZM44 60C49 65 52 70 52 77C49.6 70.6 46 65.4 40 60.4ZM70 57.6C76 63 81 71 82 81C78.6 72 73.4 64 66.4 58ZM60 58.8C62 54 66 49 72 46.4C68.6 50 66 54 64.4 58.4ZM90 56C92 52 96 50 100 49.8C97 51.6 95.4 53.4 94 56Z'
const marks = 'M38 69C46 65 58 60.5 63 61.4C67 62.2 60 66 52 68.6C45 71 34 71.4 38 69ZM78 72.4C84 67.4 95 62 98.4 63.4C101.4 64.8 93 71.6 87 75C81 78 74.4 75.6 78 72.4Z'

const at = (x, h) => `${x.toFixed(1)} ${(edge(x) + h).toFixed(1)}`
// the mark of the ham that Google shows only below the lettuce, here with its upper end
const mark = 'M12.2 79.3C12.3 80.5 14.6 82.5 18.8 84.5C23.3 86.6 29.2 87 29.1 86.8C29.1 86.8 32 89.1 35.4 90.2C39.4 91.5 43.6 92.7 46.9 93C49.9 93.2 50.5 92.6 49.4 91.5C48.3 90.4 45.3 88.6 45.3 88.6C40 86.8 34 85.8 29.6 83C25.4 80.4 22 79.7 19 80C16 80.2 12 78.4 12.2 79.3Z'

// ---- the cut face, drawn along the cut: h is how deep under the upper edge
const FACE = '#f3cb8c'
const wave = (list) => { const p = list.map(([x, h]) => [x, edge(x) + h]); let s = `M${p[0].map((n) => n.toFixed(1)).join(' ')}`; const n = p.length, g = (i) => p[(i + n) % n]; for (let i = 0; i < n; i++) { const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2), k = 6; s += `C${[b[0] + (c[0] - a[0]) / k, b[1] + (c[1] - a[1]) / k, c[0] - (d[0] - b[0]) / k, c[1] - (d[1] - b[1]) / k, ...c].map((z) => z.toFixed(1)).join(' ')}` } return s + 'Z' }
const bread = (x0, x1, h, deep, hint) => { const e = (x, y) => at(x, h + y); return [
  draw(`M${e(x0, -.3)}L${e(x1, -.3)}C${e(x1 + .3, 3)} ${e(x1 + .2, deep - 4)} ${e(x1 - .5, deep - 1.6)}C${e(x1 - .9, deep - .3)} ${e(x1 - 1.4, deep)} ${e(x1 - 2.6, deep)}L${e(x0 + 6, deep)}C${e(x0 + 2, deep)} ${e(x0 - .4, deep - 5)} ${e(x0, -.3)}Z`, CRUST, hint + '-crust'),
  draw(`M${e(x0 + 3.8, -.3)}L${e(x1 - 2.6, -.3)}C${e(x1 - 2.3, 3)} ${e(x1 - 2.4, deep - 4)} ${e(x1 - 3, deep)}L${e(x0 + 7.4, deep)}C${e(x0 + 4.8, deep - 1.6)} ${e(x0 + 3.4, deep - 5)} ${e(x0 + 3.8, -.3)}Z`, FACE, hint + '-crumb')] }
const slab = (a, b, h, t, i) => { const e = (x, y) => at(x, h + y), l = 1.2 + .5 * (i % 3), r = 2.2 - .5 * (i % 3), m = t * (i % 2 ? .42 : .56); return `M${e(a, m)}C${e(a, l * .3)} ${e(a + l * .4, .2)} ${e(a + l + 2, 0)}L${e(b - r - 2, 0)}C${e(b - r * .4, .2)} ${e(b, r * .3)} ${e(b, t - m)}C${e(b, t - r * .3)} ${e(b - r * .4, t)} ${e(b - r - 2, t)}L${e(a + l + 2, t)}C${e(a + l * .4, t)} ${e(a, t - l * .3)} ${e(a, m)}Z` }
const face = {
  low: bread(9.2, 121, 35.8, 12.8, 'low-face'),
  ham: [draw(wave([[14, 28], [60, 27], [116, 28], [119, 33], [116, 37], [60, 37], [15, 37], [11.6, 33]]), HAMD, 'ham-shade'), draw(wave([[10, 29], [24, 26.2], [44, 27], [66, 25.8], [90, 27], [108, 26], [120.6, 29.6], [120.2, 34.4], [108, 36.2], [86, 35.2], [62, 36.4], [40, 35], [22, 36.4], [11, 34.4]]), HAM, 'ham-face'), draw(wave([[17, 32.8], [32, 31.6], [52, 32.8], [74, 31.4], [96, 32.8], [113, 31.6], [97, 34], [74, 32.9], [52, 34.2], [32, 33.1]]), HAMD, 'ham-fold')],
  leaf: [draw(wave([[13, 15], [30, 14], [60, 14], [90, 14], [116, 15], [119.6, 20], [117, 27], [110, 27], [101, 29.8], [91, 28.2], [80, 30.4], [68, 28.4], [57, 29.6], [45, 28], [33, 30.6], [21, 27.2], [14, 28.6], [11, 22]]), LEAFD, 'leaf-face'),
    draw(wave([[2.8, 16.4], [4.8, 14.6], [8.4, 16.6], [18, 21.6], [31, 25.4], [44, 21.6], [57, 25], [69, 21.8], [81, 25.6], [92, 21.8], [102, 25], [111, 21], [119, 19.8], [124, 21.8], [122.6, 26], [116.4, 27], [110, 23.8], [101, 28], [91, 24.4], [80, 28.6], [68, 24.6], [57, 27.8], [45, 24.2], [33, 28.8], [21, 25.2], [12, 27], [5.4, 24], [2.4, 20.4]]), LEAF, 'leaf-ribbon')],
  tomato: [[14.6, 45, 14.6, 8], [50, 74.4, 15.6, 7.2], [78, 103.6, 14.8, 7.8], [107.4, 121.4, 15, 6.6]].map(([a, b, h, t], i) => [draw(slab(a, b, h, t, i), RED, 'tomato-skin'), draw(slab(a + 1.9, b - 1.9, h + .8, t - 2.3, i + 2), FLESH, 'tomato-flesh')]),
  cheese: [draw(wave([[14, 10], [60, 10], [116.4, 10], [117, 14.6], [112, 16.4], [106, 18.6], [100, 16], [84, 15.6], [77, 18.4], [72, 16.2], [56, 15.8], [48, 19.4], [42, 16], [28, 15.6], [18, 17.4], [14, 15]]), CHEESED, 'cheese-shade'), draw(wave([[14, 10], [60, 10], [116.2, 10], [116.4, 13.2], [112, 14.9], [106, 17], [100, 14.6], [84, 14.2], [77, 16.9], [72, 14.8], [56, 14.4], [48, 17.8], [42, 14.6], [28, 14.2], [18, 15.9], [14, 13.8]]), CHEESE, 'cheese-face')],
  lid: bread(6.2, 121.3, 0, 12.4, 'lid-face'),
}

// ---- the clock
const PRESS = 3, CUT = 12, OFF = 23, LEFT = 31, AWAY = 37.5, NOW = CUT + .02
const only = (hint, a, b, ...kids) => f.group(hint, { fade: time([[0, 0, 'hold'], [a, 1, 'hold'], [b, 0]]) }, ...kids)
// how deep the knife presses each layer and how far its strokes drag it along the cut, and how it breathes out again once it is free
const squeeze = (y, x) => [[0, 0, 0], [PRESS, 0, 0], [5.5, -x, y * .7 + x * .18], [8, x, y * .8 - x * .18], [10.2, -x * .7, y * .9 + x * .13], [CUT, 0, y, 'hold']]
const freed = (y, late = 0) => ({ move: time([[0, 0, y, 'hold'], [CUT, 0, y, 'glide'], [CUT + 6 + late, 0, -y * .55], [CUT + 11 + late, 0, y * .2], [CUT + 15 + late, 0, 0, 'hold'], [N - 1, 0, y]]) })
// a layer: pressed, gone with the cut, then it falls in from above and lands at `land`; what comes later says how it answers
const fall = (y, x, start, land, after) => ({ move: time([...(y ? squeeze(y, x) : [[0, 0, 0, 'hold']]), [NOW, 0, -140, 'even'], [start, 0, -140, 'drop'], [land, ...after[0]], ...after.slice(1)]) })
const LOW = 41, HAMS = 47, LEAFS = 53, CHEESES = 65, LID = 71.5

// ends that trail while it falls and slap down after the middle
const flap = (k) => (x, y) => { const u = Math.abs(x - 63) / 60; return [x, tenth(y + k * u * u)] }
const bends = (list) => time([[0, flap(0), 'hold'], ...list.map(([m, k, ...c]) => [m, flap(k), ...c])])
const under = (y, until) => ({ move: time([[0, 0, 0, 'hold'], [NOW, 0, y, 'hold'], [until, 0, y], [until + 2.5, 0, 0]]) })
const knock = (hint, pivot, from, land, ...kids) => f.group(hint, { pivot, turn: time([[0, 0, 'hold'], [NOW, from, 'hold'], [land - 1, from * .8, 'even'], [land + 1.4, 0], [land + 2.8, from * .13], [land + 4.2, 0]]) }, ...kids)

const low = f.group('low', fall(0, 0, LOW - 7, LOW, [[0, 0]]), knock('low-knock', [24, 104], -7, LOW, draw(lowRim, CRUST, 'low-rim'), draw(lowSide, SIDE, 'low-side'), f.part(1), draw(lowTop, CRUMB, 'low-top')))
const hamBend = bends([[HAMS - 7, -13], [HAMS, -9, 'even'], [HAMS + 2, 1.6], [HAMS + 5, 0]])
const ham = f.group('ham', fall(.8, .4, HAMS - 7, HAMS, [[0, 0]]), f.group('ham-under', under(2.4, HAMS), draw(hamTop, HAMD, 'ham-edge', { shape: hamBend })), draw(hamTop, HAM, 'ham', { shape: hamBend }), draw(marks, HAMD, 'ham-mark'), f.group('ham-front', { move: time([[0, 0, 0, 'hold'], [HAMS - 7, 0, -5], [HAMS, 0, -3, 'even'], [HAMS + 2, 0, .4], [HAMS + 5, 0, 0]]) }, draw(mark, HAMD, 'ham-mark')), f.part(5))
const leafBend = bends([[LEAFS - 7, -20], [LEAFS, -15, 'even'], [LEAFS + 2.4, 5], [LID, 0, 'rise'], [LID + 2.8, -9], [LID + 6, 3.4], [LID + 9.5, 0]])
const leaf = f.group('leaf', fall(1.8, .7, LEAFS - 7, LEAFS, [[0, -2.8], [60, 0, -2.8, 'fall'], [62, 0, -1.6, 'rise'], [64.5, 0, -2.6, 'fall'], [CHEESES + 1, 0, -1.2, 'rise'], [LID, 0, -2, 'even'], [LID + 1.4, 0, 2, 'rise'], [LID + 6, 0, 0]]),
  f.group('leaf-under', under(2.4, LID - .5), draw(leafTop, LEAFD, 'leaf-edge', { shape: leafBend })), draw(leafTop, LEAF, 'leaf', { shape: leafBend }), draw(veins, '#d3e45c', 'vein'),
  f.window('leaf', draw('M12 60L60 46L98 46L122 56L113 68L95 84L81 95L60 90L36 86L18 77Z', '#ffffff', 'seen'), f.group('leaf-shade', { move: time([[0, 0, 0, 'hold'], [NOW, 0, -70, 'hold'], [CHEESES - 2.5, 0, -70], [CHEESES + .5, 0, 0]]) }, f.part([7, 8, 9]))))
const shadow = f.group('lid-shade', { move: time([[0, 0, 0, 'hold'], [NOW, 0, -90, 'hold'], [LID - 4, 0, -90, 'even'], [LID, 0, 0]]) }, draw('M-10 -60L140 -60L140 40L78 96L20 84L-10 70Z', RED, 'lid-shade'))
const answer = { move: time([...squeeze(2.6, 1).slice(0, -1), [CUT, 0, 2.6, 'hold'], [NOW, 0, -3.4], [CHEESES, 0, -3.4, 'even'], [CHEESES + 1.4, 0, -1.6, 'rise'], [LID, 0, -2.8, 'even'], [LID + 1.5, 0, 2, 'rise'], [LID + 6, 0, 0]]) }
const tomato = f.group('tomatoes', answer, slices.map((s, i) => { const land = 58 + [0, 1.6, .6, 2.8, 3.8][i], out = [[0, -1], [4, .6], [-3.6, 1], [2.4, 1.6], [-1.4, 2.4]][i], tilt = [14, -18, 11, -12, 16][i]
  return f.group('tomato', { move: time([[0, 0, 0, 'hold'], [NOW, 0, -140, 'even'], [land - 6, 0, -140, 'drop'], [land, 0, .8], [land + 2.4, 0, 0, 'even'], [LID, 0, 0, 'rise'], [LID + 1.8, ...out], [LID + 6 + i * .7, 0, 0]]) },
    f.group('tomato-turn', { pivot: [s[0], s[1]], turn: time([[0, 0, 'hold'], [NOW, tilt, 'even'], [land - 5, tilt, 'even'], [land, 0]]) }, slice(s), s[5] ? f.window('face', draw(oval(s[0], s[1], s[2], s[3] + .2), '#ffffff', 'seen'), shadow) : '')) }))
const cheeseBend = bends([[CHEESES - 7, -11], [CHEESES, -8, 'even'], [CHEESES + 2.4, 2.4], [LID, 0, 'rise'], [LID + 2, 3], [LID + 6, 0]])
const cheese = f.group('cheese', fall(3.4, 1.4, CHEESES - 7, CHEESES, [[0, -3.6], [CHEESES + 2, 0, -4.4], [LID, 0, -3.6, 'even'], [LID + 1.4, 0, 3.4, 'rise'], [LID + 4.6, 0, -1], [LID + 7.6, 0, 0]]), f.group('cheese-under', under(2, LID - .5), draw(cheeseTop, CHEESED, 'cheese-edge', { shape: cheeseBend })), draw(cheeseTop, CHEESE, 'cheese', { shape: cheeseBend }))
const lid = f.group('lid', fall(4.4, 1.9, LID - 7, LID, [[0, 0, 'even'], [LID + 1.4, 0, 4, 'rise'], [LID + 4.6, 0, -1.4], [LID + 7.6, 0, 0]]), knock('lid-knock', [78, 78], 8, LID, f.part([16, 17, 18])))

// ---- the two halves
const w = (i, h) => draw(half(P[i], h, 1), f.parts[i].fill, `front-${i}`)
const back = only('back', CUT, AWAY, f.group('back-side', { move: time([[0, 0, 0], [LEFT, 0, 0, 'go'], [AWAY, 22, 130, 'hold'], [N - 1, 0, 0]]) }, f.group('back-tip', { pivot: [100, 90], turn: time([[0, 0], [LEFT - 3, 0], [LEFT, 1.4, 'go'], [AWAY, -9, 'hold'], [N - 1, 0]]) },
  face.low, f.group('back-ham', freed(.8, 1), face.ham), f.group('back-leaf', freed(1.8, 2), face.leaf), f.group('back-tomato', freed(2.6, 1), face.tomato), f.group('back-cheese', freed(3.4, .5), face.cheese),
  f.group('back-lid', freed(4.4), face.lid, [16, 17, 18].map((i) => draw(half(P[i], i === 18 ? .5 : 0, -1), f.parts[i].fill, `back-${i}`))))))
const fore = only('front', CUT, OFF, f.group('front-side', { move: time([[0, 0, 0], [CUT, 0, 0, 'brake'], [CUT + 3, 3, 7, 'even'], [CUT + 5, 4, 10, 'go'], [OFF, 24, 118, 'hold'], [N - 1, 0, 0]]) }, f.group('front-tip', { pivot: [8, 60], turn: time([[0, 0], [CUT, 0, 'rise'], [CUT + 2, 3], [CUT + 5, 1.6, 'go'], [OFF, 7, 'hold'], [N - 1, 0]]) },
  w(0, 30), f.part(1), w(2, 30), f.group('back-ham', freed(.8, 1), w(3, 20), f.part([4, 5])), f.group('back-leaf', freed(1.8, 2), w(6, 6), f.part([7, 8, 9])), f.group('back-tomato', freed(2.6, 1), f.part([10, 11, 12, 13])), f.group('back-cheese', freed(3.4, .5), f.part(14), w(15, 6)),
  f.group('back-lid', freed(4.4), w(16, 0), w(17, 0), w(18, -.4)))))
// the kit writes the curve into every moment; where most moments of a movement share one, it is said once, where the movement is used
const tight = () => { const file = new URL('../raw/sandwich.svg', import.meta.url), P = 'animation-timing-function: '; let s = readFileSync(file, 'utf8')
  s = s.replace(/@keyframes ([\w-]+) \{\n([\s\S]*?)\n\}/g, (all, name, body) => { const rows = body.split('\n'), use = {}, of = (l) => l.split(P)[1]?.slice(0, -2) ?? 'linear', last = rows.length - 1; rows.forEach((l, i) => { if (i < last && !of(l).startsWith('steps')) use[of(l)] = (use[of(l)] ?? 0) + (of(l) === 'linear' ? 29 : of(l).length) })
    const best = Object.entries(use).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'linear'; if (best === 'linear') return all
    swaps.push([name, best]); return `@keyframes ${name} {\n${rows.map((l, i) => (i === last ? l : of(l) === best ? l.split('; ' + P)[0] + ' }' : of(l) === 'linear' ? l.slice(0, -2) + `; ${P}linear }` : l)).join('\n')}\n}` })
  for (const [name, best] of swaps) s = s.replaceAll(`${name} var(--time) linear`, `${name} var(--time) ${best}`)
  writeFileSync(file, s); console.log('written tight:', (s.length / 1024).toFixed(1) + ' KB') }, swaps = []
f.save(back, fore, low, ham, leaf, tomato, cheese, lid)
tight()
