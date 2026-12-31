import { readFileSync, writeFileSync } from 'node:fs'; import { food } from '../tools/stage.mjs'; import { cubic, bend } from '../tools/cubic.mjs'
const LAST = 72, on = (t) => (t / LAST) * 100 // every moment below is a picture, 30 a second
const f = food('shoe', { seconds: LAST / 30, story: 'The shoe rises onto its ball so that the leather creases, knocks its heel down, and taps its toe twice while it waits.' })
const rad = Math.PI / 180, smooth = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * x * (x * (6 * x - 15) + 10) }, r1 = (z) => Math.round(z * 10) / 10
const ease = { even: (x) => x, glide: (x) => x * x * (3 - 2 * x), rise: (x) => 1 - (1 - x) ** 2, fall: (x) => x ** 2 }
const track = (l) => (t) => { let i = 1; while (i < l.length - 1 && t > l[i][0]) i++; const [a, v, e] = l[i-1], [b, w] = l[i]; return v + (w - v) * ease[e ?? 'glide'](Math.min(1, Math.max(0, (t - a) / (b - a)))) }
// the act: heel up, toe up, how far the toe cap curls up against the rest, and the tongue with the laces, which comes late.
// After each blow the shoe stands flat for three pictures, and only the tongue answers
const heel = track([[0, 0], [4, 0], [20, 48, 'fall'], [28, 0], [LAST, 0]])
const toe = track([[0, 0], [31, 0], [38, 16.5, 'fall'], [41, 0], [44, 0], [49, 11, 'fall'], [52, 0], [LAST, 0]])
const curl = track([[0, 0], [31, 0], [38, 9, 'fall'], [41, 0], [44, 0], [49, 6, 'fall'], [52, 0], [LAST, 0]])
const nod = track([[0, 0], [4, 0], [9, -2.2], [20, 1.2], [28, 3.2], [30, -5], [32.5, 2.4], [38, .6], [41, -2.4], [43, 3.2], [45.5, -2], [49, .6], [52, -2.4], [54, 3.6], [56.5, -5.5], [59, 2], [61, 0], [LAST, 0]])
// the foot's own line, from the heel to the toe: in front of the ball everything turns against the rest, in one soft bow
const A = [0, 100], dir = [Math.cos(9.5 * rad), Math.sin(9.5 * rad)], nor = [dir[1], -dir[0]], from = 64, to = 110, N = 60
const spine = (deg) => { const q = [[from * dir[0] + A[0], from * dir[1] + A[1]]], h = [0], l = (to - from) / N; for (let i = 1; i <= N; i++) { const a = -deg * smooth((i - .5) / N) * rad; h.push(-deg * smooth(i / N) * rad); q.push([q[i-1][0] + l * (dir[0] * Math.cos(a) - dir[1] * Math.sin(a)), q[i-1][1] + l * (dir[0] * Math.sin(a) + dir[1] * Math.cos(a))]) } return { q, h } }
const turned = ([x, y], a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)], along = (x, y) => (x - A[0]) * dir[0] + (y - A[1]) * dir[1]
const front = (deg) => { const { q, h } = spine(deg); return (x, y) => { const s = along(x, y), o = (x - A[0]) * nor[0] + (y - A[1]) * nor[1]; if (s <= from) return [x, y]; const k = Math.min(N, (s - from) / (to - from) * N), i = Math.min(N - 1, Math.floor(k)), g = k - i, a = h[i] + (h[i+1] - h[i]) * g, over = Math.max(0, s - to), d = turned(dir, a), n = turned(nor, a); return [q[i][0] + (q[i+1][0] - q[i][0]) * g + d[0] * over + n[0] * o, q[i][1] + (q[i+1][1] - q[i][1]) * g + d[1] * over + n[1] * o] } }
const sway = (n) => (x, y) => { const w = Math.exp(-(((x - 54) / 13) ** 2) - (((y - 57) / 13) ** 2)) * smooth((62.8 - along(x, y)) / 10); return [x + n * w, y + .35 * n * w] }
// the kit asks for one point after the other: hand it a finished list
const list = (v) => { let i = -2; return () => { i = (i + 2) % v.length; return [v[i], v[i+1]] } }
// an outline through a bend: the points go along, the handles turn with their point, so that a smooth line stays smooth
const carried = (go, v) => { const out = []; for (let i = 0; i < v.length; i += 2) { const k = Math.max(0, Math.round(i / 6) * 6), [x, y] = [v[k], v[k+1]], [dx, dy] = [v[i] - x, v[i+1] - y], z = go(x, y); if (k === i) { out.push(...z.map(r1)); continue } const e = .02, p = go(x + dx * e, y + dy * e); out.push(...[0, 1].map((j) => r1(z[j] + (p[j] - z[j]) / e))) } return out }
const bow = (t, v) => { const b = heel(t) + curl(t); return b ? list(carried(front(b), v)) : null }
// the whole: the toe stays where it stands while the heel is up, the heel rolls on the spot under its ankle while the toe is up
const P = [64, 118], H = [7, 85.5], pose = (t) => { const g = heel(t), p = -toe(t); if (g) { const q = front(g)(118, 114), z = turned([q[0] - P[0], q[1] - P[1]], g * rad); return [118 - P[0] - z[0], 114 - P[1] - z[1], g] } const z = turned([H[0] - P[0], H[1] - P[1]], p * rad); return [H[0] - P[0] - z[0], H[1] - P[1] - z[1], p] }
const ups = [0, 4, 7.5, 10, 12, 14.5, 17, 20, 22.5, 24.5, 26.3, 28], steps = [...ups, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 44, 45, 46, 47, 48, 49, 50, 51, 52, LAST], nods = [0, 4, 9, 20, 28, 30, 32.5, 38, 41, 43, 45.5, 49, 52, 54, 56.5, 59, 61, LAST]

const bows = (v) => [...ups.map((t) => [on(t), bow(t, v), 'even']), ...[31, 38, 41, 44, 49, 52, LAST].map((t) => [on(t), bow(t, v), t === 38 || t === 49 ? 'fall' : t === 31 || t === 44 ? 'glide' : 'even'])], sways = (d) => nods.map((t) => [on(t), nod(t) ? list(d.flatMap((p) => carried(sway(nod(t)), p.v))) : null])
// more points where it bends, the same line
const finer = (v0, size) => { const v = v0.slice(0, 2); for (let i = 2; i < v0.length; i += 6) { const c = [v.at(-2), v.at(-1), ...v0.slice(i, i + 6)], n = Math.max(c[0], c[6]) > 60 && Math.min(c[0], c[6]) < 112 ? Math.max(1, Math.ceil(Math.hypot(c[6] - c[0], c[7] - c[1]) / size)) : 1; let rest = c; for (let k = n; k > 1; k--) { const u = 1 / k, m = (a, b) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], pt = [0, 2, 4, 6].map((j) => [rest[j], rest[j+1]]), a = m(pt[0], pt[1]), b = m(pt[1], pt[2]), e = m(pt[2], pt[3]), g = m(a, b), h = m(b, e), z = m(g, h); v.push(...a, ...g, ...z); rest = [...z, ...h, ...e, ...pt[3]] } v.push(...rest.slice(2)) } return v }
const near = (v, x, y) => { let b = 0; for (let i = 0; i < v.length; i += i ? 6 : 6) if (Math.hypot(v[i] - x, v[i+1] - y) < Math.hypot(v[b] - x, v[b+1] - y)) b = i; return b }
const tail = (v, ...p) => { const [x, y] = [v.at(-2), v.at(-1)], [a, b] = p; return [...v, x + (a - x) / 3, y + (b - y) / 3, x + 2 * (a - x) / 3, y + 2 * (b - y) / 3, a, b] }
const part = (i, more) => f.outline(f.parts[i].d, { fill: f.parts[i].fill, opacity: f.parts[i].opacity, hint: { 0: 'inside', 5: 'seam', 10: 'lining' }[i], shape: sways(f.parts[i].d), ...more })
// the leather is two pieces that lie over each other: the back, where only the tongue nods, and the front, which bends
const skin = f.parts[3].d, v = skin[0].v, T = near(v, 68.71, 70.61), B = near(v, 43.38, 107.7), back = [{ v: v.slice(T, B + 2), closed: true }, skin[1]], cap = [{ v: tail(finer([...v.slice(B), ...v.slice(2, T + 2)], 14), 50, 86), closed: true }]
// the sole goes on a little way under the leather, so that no gap can open between them
const w = f.parts[4].d[0].v, E = (() => { let b = 0; for (let i = 0; i < w.length; i += 6) if (w[i] < w[b]) b = i; return b })()
const under = cubic(`M${w[0]} ${w[1]}C${w[0] - 3} 109 116 109 110 111C100 114.5 88 116.5 78 116C62 114.5 52 109.5 43.500 104C36 100 28 98 ${w[E]} ${w[E+1]}`)[0].v, sole = [{ v: [...under, ...finer(w.slice(E), 16).slice(2)], closed: true }]
const gleam = [{ v: finer(f.parts[13].d[0].v, 14), closed: true }]
const lace = ['M53.55 72.39C56.64 68.99 60.48 66.07 65.05 65.57', 'M56.77 76.69C60.03 73.3 63.9 70.39 68.55 69.7', 'M60.49 80.86C62.67 78.46 68.48 73.74 72.91 73.74', 'M64.05 85.49C68.05 81.89 71.72 79.36 76.94 78.09'].map((d) => f.outline(d, { stroke: '#263238', width: 2.19, hint: 'lace' }))
// the upper fold is open at the outline, where the leather buckles, and runs inwards to a thin end; the lower one is thin at both ends, comes out of the upper one and goes back into it, so that neither is ever a fleck on its own
const roof = (x) => { const c = cap[0].v; for (let i = 0; i < c.length - 2; i += 6) if (c[i] >= x && c[i+6] <= x && c[i+1] < 100) { let a = 0, b = 1; const at = (u, j) => (1-u)**3 * c[i+j] + 3 * u * (1-u)**2 * c[i+2+j] + 3 * u*u * (1-u) * c[i+4+j] + u**3 * c[i+6+j]; for (let k = 0; k < 30; k++) { const m = (a + b) / 2; if (at(m, 0) > x) a = m; else b = m } return [x, at(a, 1)] } }
const clip = (x) => Math.min(1, Math.max(0, x)), mix = (a, b, u) => a.map((z, i) => z + (b[i] - z) * u), opened = (t, from, full) => clip((heel(t) / 48 - from) / (full - from))
const beside = (a, b) => { const d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d); return (u, o) => [a[0] + d[0] * u - d[1] / l * o, a[1] + d[1] * u + d[0] / l * o] }
const M = roof(91), upper = (t) => { const m = opened(t, .18, .8), g = Math.sqrt(m), q = mix(M, [71, 105.5], .3 + .7 * m), c = beside(M, q), w = 1.5 * g, h = -2.8 * g, half = 2.6 * g + 4.4 * m * m, a = roof(M[0] + half), b = roof(M[0] - half); return { m, mid: (u) => c(u, 3 * h * u * (1 - u)), v: [a, c(.35, h - w), c(.7, h - w * .5), q, c(.7, h + w * .5), c(.35, h + w), b, mix(b, a, 1/3), mix(b, a, 2/3), a] } }
const lower = (t) => { const m = opened(t, .5, .85), e = m * m * (3 - 2 * m), over = upper(t), a = mix(over.mid(.3), [88, 99], e), b = mix(over.mid(.85), [77, 109.5], e), c = beside(a, b), w = m ? .5 + 1.1 * e : 0, h = -1.8 * e; return { m, v: [a, c(.35, h - w), c(.7, h - w * .5), b, c(.7, h + w * .5), c(.35, h + w), a] } }
const crease = (fold) => { const at = (t) => fold(t).v.flatMap((p) => front(heel(t))(...p).map(r1)); return f.outline([{ v: at(0), closed: true }], { fill: '#784d30', hint: 'crease', shape: [...ups, LAST].map((t) => [on(t), heel(t) ? list(at(t)) : null, 'even']) }) }
f.save(f.group('step', { pivot: P, move: steps.map((t) => { const p = pose(t); return [on(t), p[0], p[1], 'even'] }), turn: steps.map((t) => [on(t), pose(t)[2], 'even']) }, // the dark inside reaches under the tongue, so that nothing shows through when the tongue nods
  f.outline(bend(f.parts[0].d, (x, y) => [x + 2.5 * smooth((x - 33) / 10), y]), { fill: '#263238', hint: 'inside' }), f.part([1, 2]), f.outline(sole, { fill: '#4e342e', hint: 'sole', shape: bows(sole[0].v) }), f.outline(back, { fill: '#a06841', hint: 'back', shape: sways(back) }), f.outline(cap, { fill: '#a06841', hint: 'front', shape: bows(cap[0].v) }),
  crease(lower), crease(upper), part(5), f.group('laces', { pivot: [66, 88], turn: nods.map((t) => [on(t), nod(t) * 1.5]) }, lace), part(10), f.part([11, 12]), f.outline(gleam, { fill: '#f29657', opacity: .7, hint: 'shine', shape: bows(gleam[0].v) })))

// moments that say the same are written once
const file = new URL('../raw/shoe.svg', import.meta.url).pathname, once = readFileSync(file, 'utf8').replace(/(@keyframes [\w-]+ \{\n)([\s\S]*?)(\n\})/g, (_, a, b, c) => { const says = new Map(); for (const l of b.split('\n')) { const [, at, what] = /^([^{]+) (\{.*)$/.exec(l); says.set(what, [...(says.get(what) ?? []), at]) } return a + [...says].map(([what, at]) => `${at.join(', ')} ${what}`).join('\n') + c })
writeFileSync(file, once); console.log(once.length, 'bytes')
