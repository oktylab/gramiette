import { readFileSync, writeFileSync } from 'node:fs'
import { food, press } from '../tools/stage.mjs'
import { cubic, bend } from '../tools/cubic.mjs'
const f = food('egg', { seconds: 3.4, story: 'The shell cracks and drops off, the boiled egg in it is eaten bite by bite, and a new egg rolls in and rocks upright on its broad end.' })
const skin = f.parts[0].d, shell = () => f.range(0, 8), r1 = (v) => +v.toFixed(1)
// the outline as points, for the rolling
const pts = (d, n = 40) => { const out = [], v = d[0].v; for (let i = 2, x = v[0], y = v[1]; i < v.length; i += 6) { for (let k = 0; k < n; k++) { const t = k / n, u = 1 - t, q = (a, b, c, e) => u*u*u*a + 3*u*u*t*b + 3*u*t*t*c + t*t*t*e; out.push([q(x, v[i], v[i+2], v[i+4]), q(y, v[i+1], v[i+3], v[i+5])]) } x = v[i+4]; y = v[i+5] } return out }
const EDGE = pts(skin), FOOT = Math.max(...EDGE.map((p) => p[1])), C = [63.7, 64]
// a new shape for every moment, point by point (all shapes of one list have the same number of points)
const to = (d) => { const all = cubic(d).flatMap((p) => p.v); let i = 0; return () => { const p = [all[i], all[i + 1]]; i = (i + 2) % all.length; return p } }
const line = (p) => p.map(([x, y]) => `${r1(x)} ${r1(y)}`).join('L'), only = (hint, from, till, ...k) => f.group(hint, { fade: [[0, 0, 'hold'], [from, 1, 'hold'], [till, 0, 'hold'], [100, 0]] }, ...k)

// ---- moments ----
const CRACK1 = 6, CRACK2 = 11.5, OPEN = 18, POP = 21, DROP1 = 26.5, DROP2 = 30, B1 = 39, B2 = 49.5, B3 = 55, GONE = 60.5, IN = 65

// ---- the break: one line round the body, one down the front ----
const round = [[8, 60], [19, 60], [25, 69], [44, 57], [48, 64], [55, 60], [62, 70], [70, 65], [83, 75], [88, 62], [97, 66], [120, 48]], M = 6
const down = [round[M], [58, 80], [70, 90], [66, 98], [72, 104], [69, 116], [76, 130]]
const off = (p, dx, dy) => p.map(([x, y]) => [x + dx, y + dy]), rev = (p) => [...p].reverse()
const LIP = '#ffe4c4', INSIDE = '#dfa878'
// ---- the crack: thick where it began, a point where it ends ----
const crackLine = (p, wide, end0 = 0) => { const len = [0]; for (let i = 1; i < p.length; i++) len.push(len[i-1] + Math.hypot(p[i][0] - p[i-1][0], p[i][1] - p[i-1][1])); const L = len.at(-1)
  return (much) => { const end = L * much, at = p.map((q, i) => { if (len[i] <= end) return { q, w: end0 + wide * (1 - len[i] / (end + .001)) ** .6 }; const j = len.findIndex((l) => l > end), a = p[j-1], b = p[j], t = (end - len[j-1]) / (len[j] - len[j-1]); return { q: [a[0] + (b[0]-a[0]) * t, a[1] + (b[1]-a[1]) * t], w: 0 } }); const side = (k) => at.map(({ q, w }, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [q[0] - (b[1] - a[1]) / l * w * k, q[1] + (b[0] - a[0]) / l * w * k] }); return `M${line(side(.45))}L${line(rev(side(-.45)))}Z` } }
const run = crackLine(round, 2.6, .5), fork = crackLine(down, 2, .5), twig = crackLine([round[2], [27, 79], [23, 86], [26, 93]], 1.8), twig2 = crackLine([round[8], [85, 84], [80, 92]], 1.6), DARK = '#a9563a'
const crack = (l, from, keys) => f.outline(l(.02), { fill: DARK, hint: 'crack', shape: [[0, to(l(.02))], [from, to(l(.02)), 'snap'], ...keys.map(([t, m, c]) => [t, to(l(m)), c]), [100, to(l(.02))]] })
const begun = (from, k) => only('crack', from, OPEN, k)
const cracks = f.window('cracks', f.part(0), [begun(CRACK1, crack(run, CRACK1, [[CRACK1 + 3, .44], [CRACK2, .47, 'snap'], [CRACK2 + 3, 1, 'hold']])), begun(CRACK1 + 1.5, crack(twig, CRACK1 + 1.5, [[CRACK1 + 4, .7], [CRACK2, .7, 'snap'], [CRACK2 + 3, 1, 'hold']])), begun(CRACK2 + .5, crack(fork, CRACK2 + .5, [[CRACK2 + 2.5, .55], [CRACK2 + 3.4, .57, 'snap'], [CRACK2 + 5.5, 1, 'hold']])), begun(CRACK2 + 3, crack(twig2, CRACK2 + 3, [[CRACK2 + 5.2, 1, 'hold']]))])

// ---- the pieces of shell. Each takes its half of the crack and its own side branch along; the cream edge slides in over it as it opens ----
const lipOf = (p, x, y) => [only('lip', OPEN, POP + 1, f.group('lip', { move: [[0, x, y], [OPEN + .2, x, y, 'even'], [OPEN + 1.6, 0, 0], [POP + 17, 0, 0, 'hold'], [100, x, y]] }, f.outline('M' + line(p), { stroke: LIP, width: 1.8, hint: 'lip-thin' }))), only('lip', POP + 1, 40, f.outline('M' + line(p), { stroke: LIP, width: 3.4, hint: 'lip' }))]
const piece = (hint, own, region, seams, marks, ...lips) => f.window(hint, f.outline(region, { fill: '#ffffff', hint: 'cut' }), [f.part(own), f.window(hint + '-lip', f.part(0), [only('seams', OPEN, OPEN + 1.5, ...seams.map((d) => f.outline(d, { fill: DARK, hint: 'crack' }))), ...marks.map((d) => f.outline(d, { fill: DARK, hint: 'crack' })), ...lips.flat()])])
const L1 = round.slice(0, M + 1), R1 = round.slice(M)
const cap = piece('cap', [0, 1, 2, 5], `M${line(round)}L128 -10L-10 -10Z`, [run(1)], [], lipOf(round, 0, 5))
const left = piece('left', [0, 4, 6, 7, 8], `M${line(L1)}L${line(down.slice(1))}L-10 130Z`, [run(1), fork(1)], [twig(1)], lipOf(L1, 0, -5), lipOf(down, 5, 0))
const right = piece('right', [0, 3, 5, 6], `M${line(rev(R1))}L${line(down.slice(1))}L130 130Z`, [run(1), fork(1)], [twig2(1)], lipOf(R1, 0, -5), lipOf(down, -5, 0))
// their far walls, seen from the inside, behind the boiled egg: hidden behind the front until the halves tip outwards
const backTop = [[8, 52], [20, 47], [29, 53], [38, 44], [50, 49], [58, 42], [72, 48], [80, 41], [93, 50], [102, 43], [120, 46]]
const wall = (hint, p, side, low, mid, from, till) => f.window(hint, f.part(0), f.group('far', { move: [[0, 0, low], [OPEN, 0, low], [from, 0, mid], [till, 0, 0], [POP + 17, 0, 0, 'hold'], [100, 0, low]] }, f.outline(`M${line(p)}L${side}Z`, { fill: INSIDE, hint: 'inside' }), f.outline('M' + line(p), { stroke: LIP, width: 4, hint: 'far-lip' })))
const leftWall = wall('left-wall', [...backTop.slice(0, 5), [55, 55], [56, 68], [58, 90], [60, 130]], '-10 130', 22, 19, POP + 1.2, POP + 4), rightWall = wall('right-wall', [...rev(backTop.slice(7)), [73, 50], [77, 66], [80, 90], [82, 130]], '130 130', 17, 14, POP + 2, POP + 5)
const capWall = wall('cap-wall', [[8, 70], [19, 71], [26, 79], [38, 70], [47, 75], [59, 80], [70, 75], [83, 84], [93, 73], [120, 64]], '120 30L8 30', -16, -14, POP + 2.6, POP + 4)

// ---- the boiled egg ----
const boiled = bend(skin, (x, y) => [C[0] + (x - C[0]) * .952, FOOT - .6 + (y - FOOT) * .96]), WEST = pts(boiled).reduce((a, b) => (b[0] < a[0] ? b : a)), lit = bend(boiled, (x, y) => [WEST[0] + .15 + (x - WEST[0]) * .905, WEST[1] + (y - WEST[1]) * .93])
const WHITE = '#fff5e6', SHADE = '#ecd6c0', FACE = '#fffdf9', YOLK = '#ffc62e', YOLK2 = '#ff9f1c'
const shine = bend(f.parts[1].d, (x, y) => [x + 1.5, y + 1.5])
const body = () => [f.outline(boiled, { fill: SHADE, hint: 'boiled' }), f.outline(lit, { fill: WHITE, hint: 'lit' }), f.outline(shine, { fill: '#ffffff', hint: 'shine' })]
// a bite: teeth marks between cusps, each arc its own depth
const teeth = (p, deep) => `M${line([p[0]])}` + p.slice(1).map(([x, y], i) => { const [a, b] = p[i], l = Math.hypot(x - a, y - b), nx = -(y - b) / l, ny = (x - a) / l, d = deep[i]; return `C${r1(a + (x-a)*.22 + nx*d)} ${r1(b + (y-b)*.22 + ny*d)} ${r1(a + (x-a)*.78 + nx*d)} ${r1(b + (y-b)*.78 + ny*d)} ${r1(x)} ${r1(y)}` }).join('')
const RIM = pts(boiled, 2000), rim = (y, side) => { let b; for (const q of RIM) if ((q[0] - 63) * side > 0 && (!b || Math.abs(q[1] - y) < Math.abs(b[1] - y))) b = q; return b }
// The first bite opens the front once and for all: a white cut face, one round yolk in it, a rim of skin round it. Every bite after it only takes the outline further, through all of that.
const FRONT = [rim(12, 1), [40, 40], [32, 76], [51, 104], [81, 101], rim(82, 1)], FDEEP = [6, 4, 6, 6, 5]
const out = ([x, y], k = 40) => { const l = Math.hypot(x - 63, y - 70); return [x + (x - 63) / l * k, y + (y - 70) / l * k] }
const eaten = (p, deep) => teeth(p, deep) + `L${line([out(p.at(-1)), [150, 150], [-40, 150], [-40, -40], out(p[0])])}Z`
const BITE1 = eaten([rim(12, 1), [67, 41], [77, 60], rim(82, 1)], [7, 6, 8]), BITE2 = eaten([rim(56, -1), [47, 64], [71, 73], rim(92, 1)], [5, 8, 6]), BITE3 = eaten([rim(74, -1), [46, 80], [69, 87], rim(120, 1)], [4, 6, 3])
const YC = [60, 74], open_ = f.window('left-over', f.outline(BITE1, { fill: '#ffffff', hint: 'left-over', shape: [[0, to(BITE1), 'hold'], [B2, to(BITE2), 'hold'], [B3, to(BITE3), 'hold'], [GONE, to(BITE1), 'hold'], [100, to(BITE1)]] }), [
  f.outline(boiled, { fill: FACE, hint: 'face' }), f.window('within', f.outline(boiled, { fill: '#ffffff', hint: 'boiled-cut' }), f.outline(teeth(FRONT, FDEEP), { stroke: SHADE, width: 5, hint: 'face-rim' })),
  f.outline(f.oval(...YC, 22.5, 22.5), { fill: YOLK2, hint: 'yolk-deep' }), f.outline(f.oval(YC[0] - .8, YC[1] - 1.9, 21.7, 20.6), { fill: YOLK, hint: 'yolk' }),
  f.window('front', f.outline(teeth(FRONT, FDEEP) + `L${line([out(FRONT.at(-1)), [150, 150], [-40, 150], [-40, -40], out(FRONT[0])])}Z`, { fill: '#ffffff', hint: 'front' }), body())])

// ---- crumbs of yolk and white, each its own, over the lower edge of the picture ----
const crumb = (at, land, d, fill, from, over, high, turn) => only('crumb', at, at + 4, f.group('crumb-side', { move: [[0, 0, 0], [at, 0, 0, 'even'], [land, over, 0, 'hold'], [100, 0, 0]] }, f.group('crumb-fall', { pivot: from, move: [[0, 0, 0], [at, 0, 0, 'rise'], [at + (land - at) * .22, 0, -high, 'fall'], [land, 0, 138 - from[1], 'hold'], [100, 0, 0]], turn: [[0, 0], [at, 0, 'even'], [land, turn, 'hold'], [100, 0]] }, f.outline(bend(cubic(d), (x, y) => [x + from[0], y + from[1]]), { fill, hint: 'crumb' }))))
const crumbs = [crumb(B1, B1 + 4.6, 'M-5 1C-6 -3 -2 -5 1 -4L5 -3C6 0 4 1 4 3C1 5 -1 3 -3 4C-5 4 -5 2 -5 1Z', WHITE, [97, 58], 24, 6, 130), crumb(B3, B3 + 3.6, 'M-4 -1C-2 -5 1 -2 4 -4C6 -1 3 1 4 3C1 5 -1 2 -3 3C-5 2 -5 1 -4 -1Z', YOLK, [72, 88], 22, 3, 150),
  crumb(GONE, GONE + 4.4, 'M-7 1C-8 -4 -3 -6 0 -5L6 -6C9 -3 7 1 7 4C2 7 0 3 -3 5C-6 5 -7 3 -7 1Z', WHITE, [38, 97], -8, 2, -110), crumb(GONE, GONE + 3.6, 'M-5 -1C-3 -6 1 -3 5 -5C8 -1 4 1 5 4C1 6 -1 3 -4 4C-6 3 -6 1 -5 -1Z', YOLK, [51, 100], 7, 4, 150), crumb(GONE, GONE + 2.3, 'M-3 -1C-1 -4 2 -2 4 -2C4 2 1 2 -1 3C-4 3 -4 0 -3 -1Z', SHADE, [65, 112], 12, 1, 80)]

// ---- together ----
// the egg swells, the cap is flung off over its right end: it turns as it goes and is over the edge of the picture in a few pictures; its top never leaves the square on the way
const LAST = 6.3, capAt = (t) => { const u = Math.max(0, t - POP), x = 4 * u + 2.7 * u * u, deg = 4 + .95 * x, a = deg * Math.PI / 180; let top = 1e9; for (const [px, py] of EDGE) if (py < 62) top = Math.min(top, 40 + (px - 64) * Math.sin(a) + (py - 40) * Math.cos(a)); return [x + 1.4, Math.max(1.5 - top, -3) + 1.6 * Math.max(0, u - 1.5) ** 2, deg] }
const slide = Array.from({ length: 8 }, (_, i) => POP + i * LAST / 7).map((t) => [t, ...capAt(t)]), h = (k, i) => (i === slide.length - 1 ? 'hold' : 'even')
const capMove = { pivot: [64, 40], move: [[0, 0, 0], [OPEN, 0, 0, 'glide'], ...slide.map(([t, x, y], i) => [t, x, y, h(0, i)]), [100, 0, 0]], turn: [[0, 0], [OPEN, 0, 'glide'], ...slide.map(([t, , , a], i) => [t, a, h(0, i)]), [100, 0]] }
// the halves lean out and hang on the egg, still whole in the picture; then one after the other they let go and fall
const drop = (pivot, at, ease, [x1, y1, a1], [x2, a2]) => ({ pivot, move: [[0, 0, 0], [OPEN, 0, 0], [POP, x1 * ease, 0, 'glide'], [POP + 4.2, x1, y1, 'glide'], [at, x1 * 1.05, y1 + .8, 'even'], ...[1.2, 2.4, 3.6, 4.8, 6].map((u) => [at + u, x1 + (x2 - x1) * u / 6, y1 + .8 + 2.9 * u * u, u === 6 ? 'hold' : 'even']), [100, 0, 0]], turn: [[0, 0], [OPEN, 0], [POP, a1 * ease * .7, 'glide'], [POP + 4.2, a1, 'glide'], [at, a1 * 1.08, 'even'], [at + 6, a2, 'hold'], [100, 0]] })
const leftMove = drop([34, 118], DROP1, .2, [-5, 1, -11], [3, -19]), rightMove = drop([88, 118], DROP2, .03, [7, 1, 10], [-2, 20])
// every piece as one plain shape, for the shade it throws and for what its shade falls on
const inEgg = (p) => p.map(([x, y]) => (x < 20 ? [19.8, 61] : x > 108 ? [107.6, 58] : y > 122 ? [72, 123.4] : [x, y])), ring = (test, n = 7) => EDGE.filter((q, i) => i % n === 0 && test(q))
const whole3 = (p, q) => 'M' + line([...p, ...q]) + 'Z', topRim = ring(([, y]) => y < 57), rightRim = ring(([x, y]) => x > 74 && y > 61), leftRim = ring(([x, y]) => x < 70 && y > 63)
const after = (q, a) => [...q].sort((u, v) => { const g = ([x, y]) => (Math.atan2(y - 64, x - 64) * 180 / Math.PI - a + 720) % 360; return g(u) - g(v) })
const capAll = whole3(inEgg(rev(round)), after(topRim, 170)), leftAll = whole3(inEgg([...L1, ...down.slice(1)]), after(leftRim, 80)), rightAll = whole3([...inEgg(rev(R1)), ...inEgg(down.slice(1))], rev(after(rightRim, -10)))
const last = DROP2 + 6, edge = (hint, moves, d, stroke, width) => f.group(hint, moves, f.outline(d, { stroke, width, hint: 'shade' }))
const on = (h, ...k) => only(h, OPEN, last, ...k)

// ---- the new egg rolls: it always touches the ground, and goes as far as its edge is long ----
const foot = (deg) => { const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); let y = -1e9, x = 0; for (const [px, py] of EDGE) { const v = C[1] + (px - C[0]) * s + (py - C[1]) * c; if (v > y) { y = v; x = C[0] + (px - C[0]) * c - (py - C[1]) * s } } return [x, y] }
const way = new Map([[0, 0]]); { const st = .25; for (const dir of [1, -1]) { let x = 0; for (let i = 1; i <= 220 / st; i++) { const h = foot(dir * (i - .5) * st)[1] - C[1]; x += dir * h * st * Math.PI / 180; way.set(dir * i * st, x) } } }
const placeAt = (deg) => { const q = Math.round(deg * 4) / 4; return [way.get(q), FOOT - foot(q)[1], q] }
const swing = [[IN, -170], [84, 17], [90, -8], [95, 3], [98.5, 0]], N = 12
const roll = []; for (let i = 1; i < swing.length; i++) { const [a, u] = swing[i-1], [b, v] = swing[i], n = i === 1 ? N : 4; for (let k = i === 1 ? 0 : 1; k <= n; k++) { const t = k / n, e = i === 1 ? 1 - (1 - t) ** 1.9 : (1 - Math.cos(Math.PI * t)) / 2; roll.push([a + (b - a) * t, ...placeAt(u + (v - u) * e)]) } }
// the boiled egg loses its balance with every bite: it rolls a little further over on its round foot
const tilt = [[0, 0], [POP, 0], [POP + 2.5, 3], [DROP1, -4], [DROP2, 4], [DROP2 + 4, -1.5], [DROP2 + 7.5, 0], [B1, 0], [B1 + 1.6, -9], [B1 + 5, -3], [B1 + 8, -5, 'glide'], [B2, -5], [B2 + 1.6, -15], [B2 + 4, -10], [B3, -11], [B3 + 1.8, -25], [B3 + 4, -20], [GONE, -21, 'hold'], [100, 0]]
const onEgg = (...k) => f.group('boiled', { pivot: C, move: tilt.map(([t, a, c]) => [t, ...placeAt(a).slice(0, 2), c]).map((k) => k.filter((v) => v !== undefined)), turn: tilt }, f.group('soft', { pivot: [63.7, FOOT - .6], size: [[0, 1, 1], [OPEN - .1, 1, 1, 'hold'], [OPEN, 1.044, 1.037, 'glide'], [POP + .6, 1.05, 1.041], [POP + 4, .99, 1.015], [POP + 7, 1.01, .985], [POP + 10, 1, 1], ...[[B1, .95], [B2, .94], [B3, .92]].flatMap(([b, k]) => [[b, 1, 1], press(b + 1.2, k), press(b + 3.2, 1.02), [b + 5.2, 1, 1]]), [100, 1, 1]] },
  ...k)), eggGroup = [onEgg(only('whole', OPEN, B1, body()), only('open', B1, GONE, open_)), only('shadows', OPEN, last, f.window('on-egg', onEgg(f.outline(boiled, { fill: '#ffffff', hint: 'boiled-cut' })), [only('dim', OPEN, POP + 1.3, f.outline(f.parts[0].d, { fill: SHADE, hint: 'dim' })), edge('cap', capMove, capAll, SHADE, 9), edge('left', leftMove, leftAll, SHADE, 8)]))]
const jerk = [[0, 0], [CRACK1 - 1.5, 0], [CRACK1, 2, 'snap'], [CRACK1 + 1.5, -5], [CRACK1 + 4, 1.5], [CRACK2 - 1.5, 0], [CRACK2, -2.5, 'snap'], [CRACK2 + 1.5, 6], [CRACK2 + 3.5, -2], [OPEN, 0]]
const turn = [...jerk, [IN - .1, 0, 'hold'], ...roll.map(([t, , , a]) => [t, a, 'even']), [100, 0]], move = [[0, 0, 0], [CRACK1 - 1.5, 0, 0, 'even'], [OPEN, 0, 0, 'hold'], [IN - .1, 0, 0, 'hold'], ...roll.map(([t, x, y]) => [t, x, y, 'even']), [100, 0, 0]]
const whole = f.group('shut', { fade: [[0, 1, 'hold'], [OPEN, 0, 'hold'], [IN, 1, 'hold'], [100, 1]] }, f.group('roll', { pivot: C, move, turn }, shell(), cracks))

f.save(on('walls', only('cap', OPEN, POP + LAST, f.group('cap', capMove, capWall)), f.group('left', leftMove, leftWall), f.group('right', rightMove, rightWall)), eggGroup, on('shells', f.group('right', rightMove, right), only('band', POP + 1, last, f.window('on-right', f.group('right', rightMove, f.outline(rightAll, { fill: '#ffffff', hint: 'right-all' })), edge('cap', capMove, capAll, '#d98549', 5))), f.group('left', leftMove, left), only('cap', OPEN, POP + LAST, f.group('cap', capMove, cap))), crumbs, whole)
// the kit writes a straight edge as a curve: in what stands still it is written as the line it is
const file = new URL('../raw/egg.svg', import.meta.url), NUMS = /-?(?:\d+\.?\d*|\.\d+)/g, tidy = (z) => String(z).replace(/^(-?)0\./, '$1.'), short = (d) => d.replace(/c([^MZc]+)/g, (_, run) => { const v = run.match(NUMS).map(Number); let out = '', mode = ''; for (let i = 0; i < v.length; i += 6) { const [a, b, c, e, x, y] = v.slice(i, i + 6), near = (p, q) => Math.abs(p - q) < .02, flat = near(a, x / 3) && near(b, y / 3) && near(c, x * 2 / 3) && near(e, y * 2 / 3), now = flat ? 'l' : 'c'; out += (now === mode ? ' ' : now) + (flat ? [x, y] : [a, b, c, e, x, y]).map(tidy).join(' '); mode = now } return out })
const straight = (d) => d.replace(/c([^MZc]+)/g, (_, run) => 'l' + run.match(NUMS).filter((_, i) => i % 6 > 3).join(' '))
writeFileSync(file, readFileSync(file, 'utf8').replace(/ d="([^"]+)"/g, (_, d) => ` d="${short(d)}"`).replace(/@keyframes egg-crack-shape[^@]*/g, (k) => k.replace(/path\("([^"]+)"\)/g, (_, d) => `path("${straight(d)}")`)))
// most keys of a movement ease the same way: that is said once, where it is used, and only what differs stays in the keys
{ let s = readFileSync(file, 'utf8'); const s2 = [], GLIDE = 'cubic-bezier(0.4, 0, 0.5, 1)', EASE = `; animation-timing-function: ${GLIDE}`
  s = s.replace(/@keyframes ([\w-]+) \{\n([\s\S]*?)\n\}/g, (all, id, body) => { const rows = body.split('\n'), plain = rows.slice(0, -1).filter((r) => !r.includes('timing-function')).length, eased = rows.filter((r) => r.includes(EASE)).length; if (eased * 60 <= plain * 36 + 26) return all; s2.push(id); return `@keyframes ${id} {\n${rows.map((r, i) => (r.includes(EASE) ? r.replace(EASE, '') : r.includes('timing-function') || i === rows.length - 1 ? r : r.replace(/ \}$/, '; animation-timing-function: linear }'))).join('\n')}\n}` })
  for (const id of s2) s = s.replaceAll(`${id} var(--time) linear`, `${id} var(--time) ${GLIDE}`); writeFileSync(file, s); console.log((s.length / 1000).toFixed(1), 'thousand bytes of 45') }
