import { readFileSync, writeFileSync } from 'node:fs'; import { food } from '../tools/stage.mjs'; import { cubic, bend } from '../tools/cubic.mjs'
const LAST = 84, on = (t) => (t / LAST) * 100 // every moment below is a picture, 30 a second
const f = food('sauce', { seconds: LAST / 30, story: 'The tin is given a twist and spins once round on the edge of its foot like a dropped coin, until it rattles flat with its label in front.' })
const rad = Math.PI / 180, r1 = (z) => Math.round(z * 10) / 10, clip = (x, a, b) => Math.min(b, Math.max(a, x))
// a soft line through given moments that never swings past them
const track = (l) => { const n = l.length, s = l.slice(1).map((q, i) => (q[1] - l[i][1]) / (q[0] - l[i][0])), m = l.map((_, i) => (!i || i === n - 1 ? 0 : s[i-1] * s[i] <= 0 ? 0 : 2 / (1 / s[i-1] + 1 / s[i]))); return (t) => { let i = 0; while (i < n - 2 && t > l[i+1][0]) i++; const h = l[i+1][0] - l[i][0], u = clip((t - l[i][0]) / h, 0, 1), v = 1 - u; return l[i][1] * (1 + 2 * u) * v * v + h * m[i] * u * v * v + l[i+1][1] * u * u * (3 - 2 * u) - h * m[i+1] * u * u * v } }

// the tin as a body: Google's drawing sees a round tin from 24 degrees above
const X = 64.6, FOOT = 109.4, TOP = 19.1, R = 36.6, RY = 14.9, E = Math.asin(RY / R), sE = Math.sin(E), cE = Math.cos(E), TALL = (FOOT - TOP) / cE
// how far it is turned round itself, how far it leans, and where to (0 right, -90 away from us, -180 left, -270 towards us)
const turn = track([[0, 0], [3, 0], [10, -24], [13, -8], [26, 175], [38, 318], [46, 348], [56, 358], [64, 360], [LAST, 360]])
const DOWN = 66, up = track([[0, 0], [8, 0], [16, 12.5], [23, 15.5], [34, 15], [46, 15]]), lean = (t) => (t < 34 ? up(t) : 15 * Math.max(0, (DOWN - t) / (DOWN - 34)) ** .75)
const to = track([[0, 40], [8, 40], [14, 0], [22, -90], [30, -180], [37, -270], [43, -360], [48, -450], [52.5, -540], [56.5, -630], [60, -720], [63, -810], [66, -900], [LAST, -900]])
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0]], EYE = [0, cE, sE], UP = [0, -sE, cE]
const pose = (t) => { const a = lean(t) * rad, p = to(t) * rad, y = turn(t) * rad, sa = Math.sin(a), ca = Math.cos(a), g = [Math.cos(p), Math.sin(p), 0], A = [sa * g[0], sa * g[1], ca]
  const s = dot(A, EYE), c = Math.sqrt(1 - s * s), side = dot(A, UP), F0 = [Math.sin(y), Math.cos(y), 0], k = dot(F0, g), F = [F0[0] + k * (ca - 1) * g[0], F0[1] + k * (ca - 1) * g[1], -k * sa]
  const W = EYE.map((v, i) => (v - s * A[i]) / c), Q = cross(A, W).map((v) => -v), th = Math.atan2(dot(F, Q), dot(F, W)) / rad, base = [-(TALL / 2) * sa * g[0], -(TALL / 2) * sa * g[1], R * sa]
  return { lie: Math.atan2(A[0], side) / rad, c: c / cE, s: s / sE, th, x: base[0], y: -dot(base, UP) + 26 * sa } }
// a place on the front of the tin goes with it: along the tin it gets shorter, across it opens
const depth = (u, r) => RY * Math.sqrt(Math.max(0, 1 - (u / r) ** 2))
const round = (r) => ({ c, s, th }) => (x, y) => { const u = clip(x - X, -r, r), b = depth(u, r), a = clip(Math.asin(u / r) / rad + th, -90, 90) * rad; return [X + r * Math.sin(a), FOOT + (y - b - FOOT) * c + RY * Math.cos(a) * s] }
// the points go along, the handles turn with their point, so that a smooth line stays smooth
const carried = (go, v) => v.flatMap((_, i) => { if (i % 2) return []; const k = Math.round(i / 6) * 6, x = v[k], y = v[k+1], z = go(x, y); if (k === i) return z; const e = .02, p = go(x + (v[i] - x) * e, y + (v[i+1] - y) * e); return [z[0] + (p[0] - z[0]) / e, z[1] + (p[1] - z[1]) / e] })
const list = (v) => { let i = -2; return () => { i = (i + 2) % v.length; return [v[i], v[i+1]] } }
const T = [0, 3, 5, 7, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 34, 36, 38, 39.5, 41, 42.5, 44, 45.5, 47, 48.5, 50, 51.5, 53, 54.3, 55.6, 57, 58.3, 59.6, 60.8, 62, 63, 64, 65, 66, LAST]
const still = (t) => lean(t) === 0 && turn(t) % 360 === 0
// bent outlines are written ten times as large in whole numbers, which is shorter
const big = (d) => bend(d, (x, y) => [x * 10, y * 10]), tenth = (...kids) => f.group('tenth', { place: [0, 0, 0, .1] }, kids)
const bent = (d, fill, hint, how, rest) => { d = typeof d === 'string' ? cubic(d) : d; if (rest) return f.outline(big(d), { fill, hint, shape: T.map((t) => [on(t), list(d.flatMap((p) => carried(how(pose(t === LAST ? 0 : t)), p.v).map((z) => Math.round(z * 10)))), 'even']) }); return f.outline(big(d), { fill, hint, shape: T.map((t) => [on(t), still(t) ? null : list(d.flatMap((p) => carried(how(pose(t), t), p.v).map((z) => Math.round(z * 10)))), 'even']) }) }
// the same line with twice the points, for the round tomato
const halved = (v) => { const o = v.slice(0, 2); for (let i = 2; i < v.length; i += 6) { const p = [0, 2, 4, 6].map((j) => v.slice(i - 2 + j, i + j)), m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], a = m(p[0], p[1]), b = m(p[1], p[2]), c = m(p[2], p[3]), d = m(a, b), e = m(b, c); o.push(...a, ...d, ...m(d, e), ...e, ...c, ...p[3]) } return o }
const own = (i, how, hint) => bent(i === 9 ? f.parts[i].d.map((p) => ({ ...p, v: halved(p.v) })) : f.parts[i].d, f.parts[i].fill, hint, how)
const part = (i) => f.parts[i].d[0].v
// The tin without its paper needs no bending: what is straight gets shorter along the tin, and every round edge opens or closes about its own middle.
const g2 = (v) => v.join(' '), foot = part(1), ring = part(2), all = (kids) => f.group('along', { pivot: [X, FOOT], size: T.map((t) => [on(t), 1, pose(t).c, 'even']) }, kids)
const edge = (level, ...kids) => f.group('edge', { pivot: [X, level], size: T.map((t) => [on(t), 1, pose(t).s / pose(t).c, 'even']) }, kids), piece = (d, fill, hint) => f.outline(d, { fill, hint })
const body = all([piece('M28.2 24C28.3 34 28.45 59 28.23 69.06C27.92 82.71 27.85 97 27.99 103.9L31 105L100.5 105C100.56 92 100.4 74 100.4 65.8C100.4 54.91 100.8 33 100.9 24Z', '#feb502', 'paper'), edge(105, piece(`M28.1 96L28 103.4L28.01 104.37C28.01 104.37 40.5 119.56 64.81 119.45C88.78 119.34 100.42 106.69 100.42 106.69L100.49 105L100.3 96Z`, '#feb502', 'paper'))])
const base = all([piece('M27.99 104.2L28.01 104.37C28.01 104.37 28 107.6 28.29 109.4L100.35 109.4C100.41 108 100.42 106.69 100.42 106.69L100.42 105Z', '#b0b0b0', 'foot'), edge(FOOT, piece(`M28.29 109.4L${g2(foot.slice(0, 2))}C${g2(foot.slice(2, 14))}C100.27 110.7 100.33 110 100.35 109.4L99.8 106L28.6 106Z`, '#b0b0b0', 'foot'))])
const collar = [piece(`M28.1 19.6C27.95 21 27.86 22 27.86 22.89L27.87 23.4L31 23.9L99 23.9L102.42 23.4C102.47 21.9 102.35 20.4 102.23 19.6Z`, '#e0e0e0', 'collar'), edge(23.4, piece(`M28.3 20L27.87 23.4C27.93 25.3 28.19 26.3 28.19 26.3C${g2(ring.slice(20, 38))}C102.36 24.2 102.4 23.8 102.42 23.4L101.9 20Z`, '#e0e0e0', 'collar'))]
// the seam at the back is where the paper laps over itself
const seam = bent('M62.3 36C62.3 60 62.3 95 62.3 126C64 126 65 126 66.9 126C66.9 95 66.9 60 66.9 36Z', '#e59d00', 'seam', ({ c, s, th }) => round(37)({ c, s, th: th < 0 ? th + 180 : th - 180 }), true)
// the lid is seen through the hole of the rim, so its near edge is always under the rim
const hole = part(4), lid = part(5), rev = (v) => { const o = []; for (let i = v.length - 2; i >= 0; i -= 2) o.push(v[i], v[i+1]); return o }
const brim = [...rev(hole.slice(6, 32)), ...lid.slice(14, 26)], pierced = [f.parts[3].d[0], { v: rev(brim), closed: true }]
const pan = [{ v: [...lid.slice(0, 14), 34.98, 25, 47, 31.5, 65.04, 31.5, 84, 31.5, 96.27, 25, ...lid.slice(24)], closed: true }]
const DEEP = 2.8, sunk = (t) => { const { c, s } = pose(t); return DEEP * (c / s - 1) + dent(t) }
const dent = track([[0, 0], [65, 0], [67, 1.7], [69.5, -.5], [72, 0], [LAST, 0]]), TL = [...T.slice(0, -1), 67, 68, 69.5, 71, 72, LAST]
if (process.argv[2]) for (const t of T) { const p = pose(t); console.log(t, Object.entries(p).map(([k, v]) => k + ' ' + v.toFixed(2)).join('  ')) }
f.save(f.group('tin', { pivot: [X, FOOT], move: T.map((t) => { const p = pose(t); return [on(t), p.x, p.y, 'even'] }), turn: T.map((t) => [on(t), pose(t).lie, 'even']) },
  base, body, f.window('label', body, tenth(seam, [6, 7, 8, 9].map((i) => own(i, round(37), ['green', 'cream', 'name', 'tomato'][i - 6])))),
  all([...collar, edge(TOP,
    f.outline('M31 20C31 11 45 5.5 65 5.5C85 5.500 99.500 11.500 99.500 20C99.500 27 85 31.500 65 31.500C45 31.500 31 28 31 20Z', { fill: '#858585', hint: 'hollow' }), f.group('lid', { move: TL.map((t) => [on(t), 0, sunk(t), 'even']) }, f.outline(pan, { fill: '#e0e0e0', hint: 'lid' })), f.outline(pierced, { fill: '#b0b0b0', hint: 'rim' }))])))
const file = new URL('../raw/sauce.svg', import.meta.url).pathname, once = readFileSync(file, 'utf8').replace(/(@keyframes [\w-]+ \{\n)([\s\S]*?)(\n\})/g, (_, a, b, c) => { const says = new Map(); for (const l of b.split('\n')) { const [, at, what] = /^([^{]+) (\{.*)$/.exec(l); says.set(what, [...(says.get(what) ?? []), at]) } return a + [...says].map(([what, at]) => `${at.join(', ')} ${what}`).join('\n') + c })
writeFileSync(file, once); console.log(once.length, 'bytes')
