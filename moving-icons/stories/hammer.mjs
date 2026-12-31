import { food, curves } from '../tools/stage.mjs'
const SEC = 2.2
const f = food('hammer', { seconds: SEC, story: 'A block of wood with a nail in it hops up from below and lands with a knock; the hammer sets the nail with a short tap, then swings far back and drives it home so hard that the struck end stays down while the other end kicks up, and the block tumbles out of the picture as the hammer rebounds and falls back to rest.' })
Object.assign(curves, { lift: 'cubic-bezier(0.45, 0, 0.35, 1)', swing: 'cubic-bezier(0.55, 0.05, 0.85, 0.6)', stop: 'cubic-bezier(0.2, 0.7, 0.5, 1)', back: 'cubic-bezier(0.25, 0.45, 0.35, 1)' })
const at = (s) => +((s / SEC) * 100).toFixed(2), timed = (list) => list.map(([s, ...r]) => [at(s), ...r])
const eased = (name, x) => { if (name === 'even') return x; if (name === 'hold') return x >= 1 ? 1 : 0; const [a, b, c, d] = curves[name].match(/-?[\d.]+/g).map(Number), g = (p, q, t) => 3 * p * t * (1 - t) ** 2 + 3 * q * t * t * (1 - t) + t ** 3; let lo = 0, hi = 1; for (let i = 0; i < 30; i++) { const t = (lo + hi) / 2; if (g(a, c, t) < x) lo = t; else hi = t } return g(b, d, (lo + hi) / 2) }
const along = (list, s) => { let i = 1; while (i < list.length - 1 && s > list[i][0]) i++; const p = list[i - 1], q = list[i], name = typeof p.at(-1) === 'string' ? p.at(-1) : 'glide', x = eased(name, Math.min(1, Math.max(0, (s - p[0]) / (q[0] - p[0])))); return p.slice(1).filter((v) => typeof v === 'number').map((v, k) => v + (q[k + 1] - v) * x) }
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
// only the moments that a straight line between their neighbours would miss
const thin = (list, off) => { const keep = [0, list.length - 1], go = (a, b) => { let worst = 0, at = -1; for (let i = a + 1; i < b; i++) { const x = (list[i][0] - list[a][0]) / (list[b][0] - list[a][0]), d = Math.max(...list[i].slice(1).map((v, k) => Math.abs(v - list[a][k + 1] - (list[b][k + 1] - list[a][k + 1]) * x))); if (d > worst) { worst = d; at = i } } if (worst > off) { keep.push(at); go(a, at); go(at, b) } }; go(0, list.length - 1); return keep.sort((a, b) => a - b).map((i) => list[i]) }
const even = (list, off) => timed(thin(list, off).map((k) => [...k, 'even']))

// ---- moments, in seconds: a tap that sets the nail, a blow that drives it home
const IN = .12, TAP = .62, SET = .655, BLOW = 1.235, HOME = 1.27, OFF = HOME + .032, KICK = HOME + .04

// ---- the block of wood stands on the lower edge of the picture. It is moved by its middle; as long as it is on the ground, how far it is tipped says how high its middle is.
const n = 15.2, L = 3.4, W = 61.4, B = 99.6, M = 103.1, E = 106.2, D = 127.2, MID = [(L + W) / 2, (B + D) / 2]
const TOP = 87.4, HALF = 95.2, FLUSH = M - 2.4 // the top of the nail before, between and after the blows
const G = 1450, a = (W - L) / 2, b = (D - B) / 2, high = (deg) => { const r = Math.abs(deg) * Math.PI / 180; return (a - 3) * Math.sin(r) + (b - 3) * Math.cos(r) + 3 - b }
const RISE = Math.sqrt(2 * G * 5), LAND = .295 // it is thrown up from below, tops out about five units above the ground, and lands on its right corner
const start = LAND + IN, hop = (t, w, g) => Math.max(0, w * t - g * t * t / 2) // a corner that is knocked up and falls back
const kick = (t) => -(66 * (1 - Math.exp(-5.6 * t)) + 62 * t), FREE = .07, SPEED = (high(kick(FREE + .001)) - high(kick(FREE))) / .001 + 12
const pose = (s) => { // how far its middle is from where it stands, and how far it is turned
  if (s < start) { const t = s - start, y = -(-RISE * t - G * t * t / 2) + -high(3); return [0, y, 3 - 22 * t] }
  let deg = 0; if (s < start + .045) deg = 3 * (1 - ((s - start) / .045) ** 1.4); else if (s < SET) deg = -hop(s - start - .045, 48, 1150); else if (s < HOME) deg = -hop(s - SET, 128, 1700) - hop(s - SET - .151, 40, 1150)
  if (s <= KICK) return [0, -high(deg), deg]
  const t = s - KICK, k = kick(t); if (t < FREE) return [14 * t, -high(k), k]
  const q = t - FREE; return [14 * t, -high(kick(FREE)) - SPEED * q + G * q * q / 2, k] }
const below = 64, first = (() => { let s = start; while (pose(s)[1] < 66 && s > 0) s -= .001; return s })(), GONE = (() => { let s = HOME + .2; while (pose(s)[1] < below) s += .001; return s })()
const entry = pose(first), steps = []; for (let s = first; s < GONE; s += 1 / 120) steps.push(+s.toFixed(4)); for (const m of [start, start + .045, start + .045 + .0835, SET, SET + .1506, SET + .2202, KICK, KICK + FREE]) steps.push(+m.toFixed(4))
const lived = [...new Set(steps)].sort((p, q) => p - q).filter((s, i, l) => !i || s - l[i - 1] > .0015), flight = lived.map((s) => [s, ...pose(s)]), end = [GONE, ...pose(GONE)]
const boardMove = [[0, entry[0], entry[1], 'hold'], ...even([...flight, end].map((k) => k.slice(0, 3)), .16).slice(0, -1), [at(GONE), end[1], end[2], 'hold'], [at(GONE + .03), entry[0], entry[1]], [100, entry[0], entry[1]]]
const boardTurn = [[0, entry[2], 'hold'], ...even([...flight, end].map((k) => [k[0], k[3]]), .12).slice(0, -1), [at(GONE), end[3], 'hold'], [at(GONE + .03), entry[2]], [100, entry[2]]]
const nailMove = [[0, 0, 0], [TAP, 0, 0, 'stop'], [SET, 0, HALF - TOP], [BLOW, 0, HALF - TOP, 'stop'], [HOME, 0, FLUSH - TOP, 'hold'], [GONE + .03, 0, 0], [SEC, 0, 0]]
const nailTop = (s) => { const [mx, my, t] = pose(Math.min(s, HOME)), r = (t * Math.PI) / 180, X = n - MID[0], Y = TOP + along(nailMove, s)[1] - MID[1]; return [MID[0] + X * Math.cos(r) - Y * Math.sin(r) + mx, MID[1] + X * Math.sin(r) + Y * Math.cos(r) + my] }

// ---- the hammer turns round the end of its handle, where the hand is
const HAND = [112, 115.5]
// The handle in its own directions: U along it, N the way it strikes. `much` bends its end over, `short` is how much of it points away from the eye.
const U = [.686, .728], N = [-.728, .686], ROOT = [36, 31], LONG = 118, FACE = [14.5, 53.4]
const warp = (much, short) => (x, y) => { const s = Math.max(0, (x - ROOT[0]) * U[0] + (y - ROOT[1]) * U[1]) / LONG, d = much * s * s, l = -short * s; return [x + N[0] * d + U[0] * l, y + N[1] * d + U[1] * l] }
// The striking face is seen from below at rest and edge-on when it lands: `flat` 0 is Google's ellipse, 1 a narrow rim that bulges towards the eye.
const tip = (flat, rim) => (x, y) => { const v = (x - FACE[0]) * N[0] + (y - FACE[1]) * N[1]; if (!rim && v < 0) return [x, y]; const d = v * (v > 0 ? -.3 : -1.1) * flat; return [x + N[0] * d, y + N[1] * d] }
const bent = (d, w) => d.flatMap(({ v }) => { const out = [...w(v[0], v[1])]; for (let i = 2; i < v.length; i += 6) { const a = [v[i - 2], v[i - 1]], b = [v[i + 4], v[i + 5]], D = [b[0] - a[0], b[1] - a[1]], off = (x, y) => Math.abs((x - a[0]) * D[1] - (y - a[1]) * D[0]), flat = off(v[i], v[i + 1]) + off(v[i + 2], v[i + 3]) < .05 * Math.hypot(...D)
  const A = w(...a), B = w(...b); if (!flat) { out.push(...w(v[i], v[i + 1]), ...w(v[i + 2], v[i + 3]), ...B); continue }
  const h = .001, A1 = w(a[0] + D[0] * h, a[1] + D[1] * h), B1 = w(b[0] - D[0] * h, b[1] - D[1] * h); out.push(A[0] + (A1[0] - A[0]) / h / 3, A[1] + (A1[1] - A[1]) / h / 3, B[0] + (B1[0] - B[0]) / h / 3, B[1] + (B1[1] - B[1]) / h / 3, ...B) } return out })
const spots = (v) => { const out = []; for (let i = 2; i < v.length; i += 6) for (let k = 0; k <= 6; k++) { const t = k / 6, m = 1 - t, w = [m ** 3, 3 * m * m * t, 3 * m * t * t, t ** 3]; out.push([0, 1].map((q) => w.reduce((s, c, j) => s + c * v[i - 2 + 2 * j + q], 0))) } return out }
const turned = ([x, y], deg) => { const r = (deg * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r), X = x - HAND[0], Y = y - HAND[1]; return [HAND[0] + X * c + Y * s, HAND[1] - X * s + Y * c] }
const face = f.parts[4].d.flatMap((q) => spots(bent([q], tip(1, true)))), steel = f.parts.slice(2, 5).flatMap((p) => p.d.flatMap((q) => spots(q.v)))
// where the hand is when the lower edge of the face lies `deep` below the top of the nail
const strike = (s, deg, deep) => { const [x, y] = nailTop(s), p = face.map((q) => turned(q, deg)), X = p.map((q) => q[0]), mid = (Math.min(...X) + Math.max(...X)) / 2, low = Math.max(...p.filter((q) => Math.abs(q[0] - mid) < 1.6).map((q) => q[1])); return [x - mid, y + deep - low] }
const ONTAP = 1.7, ONBLOW = 4.3, HIT = 43.3
const path = [ // moment, how far it is swung down in degrees, how far the hand has moved, how much shorter the handle looks, curve
  [0, 0, 0, 0, 0], [.1, 0, 0, 0, 0, 'lift'], [.42, -4, 3, -1, 1, 'lift'], [.47, -4.6, 3, -1, 1, 'swing'],
  [TAP, 37, ...strike(TAP, 37, ONTAP), 1, 'stop'], [SET, 41, ...strike(SET, 41, ONTAP), 1, 'even'], [SET + .025, 40, ...strike(SET, 40, ONTAP), 1, 'back'],
  [1.115, -14, 5, 0, 4, 'swing'],
  [BLOW, 38, ...strike(BLOW, 38, 2), 1.5, 'stop'], [HOME, HIT, ...strike(HOME, HIT, ONBLOW), 1, 'even'], [OFF, HIT - .6, ...strike(HOME, HIT - .6, ONBLOW), 1]]
// after the blow it springs back in one go, a little too far, and falls into its rest
const Z = .62, SPIN = 15.5, PUSH = 1.5, spring = (t) => Math.exp(-Z / Math.sqrt(1 - Z * Z) * SPIN * t) * (Math.cos(SPIN * t) - PUSH / 3 * Math.sin(SPIN * t)) * (1 - smooth(.42, .56, t))
// the handle is wood: the hand is ahead of the heavy head on the way down, runs on when the head stops, and the wood rings
const ring = [[0, 0], [.47, 0, 'swing'], [TAP, 3, 'stop'], [SET + .02, 4.2, 'lift'], [SET + .09, -1.8, 'lift'], [SET + .16, .9, 'lift'], [SET + .25, 0], [1.115, 0, 'swing'], [BLOW, 5, 'stop'], [OFF, 6.5, 'lift'], [OFF + .075, -4, 'lift'], [OFF + .145, 2.6, 'lift'], [OFF + .215, -1.6, 'lift'], [OFF + .295, .8, 'lift'], [OFF + .395, 0], [SEC, 0]]
const pathAt = (s) => { if (s <= OFF) return along(path, s); const [, deg, x, y, k] = path.at(-1), p = spring(s - OFF), q = p > 0 ? p * p : 0; return [deg * p, x * q, y * q, k * q] }
const extent = (pts, deg) => { const p = pts.map((q) => turned(q, deg)), X = p.map((q) => q[0]), Y = p.map((q) => q[1]); return [Math.min(...X), Math.max(...X), Math.min(...Y), Math.max(...Y)] }
// It has to stay inside the square: the hand gives way, and if that is not enough a little more of the handle points away from the eye.
const EDGE = .5, ROOM = 128 - 2 * EDGE, moments = [...new Set([...path, ...ring].map((k) => +k[0].toFixed(4)))]
for (let i = 0; i <= SEC * 60; i++) { const s = i / 60; if (moments.every((m) => Math.abs(m - s) > .007)) moments.push(+s.toFixed(4)) }
const states = moments.sort((a, b) => a - b).map((s) => { let [deg, x, y, least] = pathAt(s); const [much] = along(ring, s), box = (k) => extent([...steel, ...spots(bent(f.parts[0].d, warp(much, k)))], deg)
  if (s >= TAP && s <= SET) [x, y] = strike(s, deg, ONTAP); if (s >= BLOW && s <= HOME) [x, y] = strike(s, deg, 2 + (ONBLOW - 2) * eased('stop', (s - BLOW) / (HOME - BLOW)))
  let lo = least, hi = 12; const fits = (k) => { const b = box(k); return b[1] - b[0] <= ROOM && b[3] - b[2] <= ROOM }; if (fits(lo)) hi = lo; else for (let i = 0; i < 20; i++) { const k = (lo + hi) / 2; if (fits(k)) hi = k; else lo = k }
  const b = box(hi), into = (a, z, m) => (a + m < EDGE ? EDGE - a : z + m > 128 - EDGE ? 128 - EDGE - z : m), X = into(b[0], b[1], x), Y = into(b[2], b[3], y); return { s, deg, x: X, y: Y, much, short: hi, flat: smooth(6, 33, deg), lost: Math.hypot(X - x, Y - y) } })
if (process.env.SAY) console.log("in", at(first), "land", at(start), "out", at(GONE), "blow", at(BLOW), at(HOME))
if (process.env.SAY > 1) states.forEach((q) => { console.log(at(q.s).toFixed(1).padStart(5), Object.values(q).map((v) => v.toFixed(2).padStart(7)).join(' '), ' face', turned(FACE, q.deg).map((v, i) => (v + [q.x, q.y][i]).toFixed(1)).join(' '), ' block', pose(q.s).map((v) => v.toFixed(1)).join(' ')) })
const turn = even(states.map((q) => [q.s, -q.deg]), .1), move = even(states.map((q) => [q.s, q.x, q.y]), .07), wood = thin(states.map((q) => [q.s, q.much, q.short]), .7), view = thin(states.map((q) => [q.s, q.flat * 6]), .55).map(([s, v]) => [s, v / 6])
const reshaped = (d, list, w) => list.map(([s, ...r]) => { const v = bent(d, w(...r)); let k = 0; return [at(s), () => { const r = [v[k], v[k + 1]]; k = (k + 2) % v.length; return r }, 'even'] })
const handle = [0, 1].map((i) => f.outline(f.parts[i].d, { fill: f.parts[i].fill, hint: 'handle', shape: reshaped(f.parts[i].d, wood, warp) }))
const seen = (i) => f.outline(f.parts[i].d, { fill: f.parts[i].fill, hint: i === 4 ? 'face' : 'head', shape: reshaped(f.parts[i].d, view, (flat) => tip(flat, i === 4)) })
// the narrow shadow it throws on the wood: hidden behind the face but for the moment in which it lies there
const GRAIN = '#a06841', shade = f.group('shadow', { move: timed([[0, 0, 0], [HOME - .02, 0, 0, 'even'], [HOME, N[0] * .9, N[1] * .9], [OFF, N[0] * .9, N[1] * .9, 'even'], [OFF + .025, 0, 0], [SEC, 0, 0]]) }, f.outline(f.parts[4].d.map((p) => ({ ...p, v: bent([p], (x, y) => { const [X, Y] = tip(1, true)(x, y), u = (X - FACE[0]) * U[0] + (Y - FACE[1]) * U[1]; return [X - U[0] * u * .16 - N[0] * .25, Y - U[1] * u * .16 - N[1] * .25] }) })), { fill: GRAIN, hint: 'shadow' }))
const hammer = f.group('swing', { pivot: HAND, move, turn }, shade, handle, seen(2), f.part(3), seen(4), f.range(5, 6))

// ---- the nail, in the steel of the hammer. Drawn as it stands before the first blow, its top at TOP
const STEEL = '#82aec0', DARK = '#2f7889', SHINE = '#b9e4ea', T = TOP
const shaft = [
  f.outline(`M${n - 2.3} ${T + 2}L${n + 2.3} ${T + 2}L${n + 2.3} ${T + 17}L${n} ${T + 21}L${n - 2.3} ${T + 17}Z`, { fill: STEEL, hint: 'steel' }),
  f.outline(`M${n - 2.3} ${T + 3}L${n + 2.3} ${T + 3}L${n + 2.3} ${T + 17}L${n} ${T + 21}L${n + .4} ${T + 6}C${n - .4} ${T + 5.9} ${n - 1.4} ${T + 5.7} ${n - 2.3} ${T + 5.4}Z`, { fill: DARK, hint: 'dark' })]
const head = [
  f.outline(`M${n - 5.6} ${T + 1.5}C${n - 5.6} ${T + .3} ${n - 3} ${T} ${n} ${T}C${n + 3} ${T} ${n + 5.6} ${T + .3} ${n + 5.6} ${T + 1.5}L${n + 5.6} ${T + 2.8}C${n + 5.6} ${T + 4.3} ${n + 3} ${T + 4.9} ${n} ${T + 4.9}C${n - 3} ${T + 4.9} ${n - 5.6} ${T + 4.3} ${n - 5.6} ${T + 2.8}Z`, { fill: STEEL, hint: 'steel' }),
  f.outline(`M${n - 5.6} ${T + 1.5}C${n - 5.6} ${T + .3} ${n - 3} ${T} ${n} ${T}C${n + 3} ${T} ${n + 5.6} ${T + .3} ${n + 5.6} ${T + 1.5}C${n + 5.6} ${T + 2.7} ${n + 3} ${T + 3} ${n} ${T + 3}C${n - 3} ${T + 3} ${n - 5.6} ${T + 2.7} ${n - 5.6} ${T + 1.5}Z`, { fill: SHINE, hint: 'shine' })]

// ---- the drawing of the block: its upper side, the nail in it, the front
const FRONT = '#c08a5c', LIGHT = '#dcae80'
const upper = f.outline(`M${L + 4.4} ${B}L${W - 3} ${B}C${W - 1.2} ${B} ${W} ${B + 1.2} ${W} ${B + 2.8}L${W} ${E + .3}L${L} ${E + .3}L${L} ${B + 4}C${L} ${B + 1.5} ${L + 1.7} ${B} ${L + 4.4} ${B}Z`, { fill: LIGHT, hint: 'light' })
// before the first blow a thin shadow to the right of the shaft, after it a small dent, after the second a deeper one round the whole head
const tight = [[-1.6, .5], [-1.2, -.2], [.6, -.5], [2.2, -.5], [3.5, -.45], [4.6, 0], [5.4, .35], [4.4, .75], [2.6, 1.1], [1.2, 1.1], [-.6, 1], [-1.4, .9], [-1.6, .5]]
const dent = [[-3.4, .3], [-3.1, -.4], [-2.4, -.6], [-1, -.8], [1.4, -1.5], [3.4, -1.2], [4.9, -.5], [5.7, .1], [4.4, .9], [2.8, 1.3], [.6, 1.7], [-2.9, 1.5], [-3.4, .3]]
const deep = [[-7, .2], [-6.9, -1.5], [-3.6, -2.5], [-.4, -2.7], [3.2, -2.9], [7.3, -1.7], [7.6, .2], [7.7, 1.8], [4.2, 2.7], [.2, 2.75], [-3.8, 2.8], [-7, 1.9], [-7, .2]]
const ringOf = (list) => list.map(([x, y]) => [n + x, M + y]), text = (l) => `M${l[0].join(' ')}` + [1, 4, 7, 10].map((i) => 'C' + l.slice(i, i + 3).flat().join(' ')).join('') + 'Z'
const into = (list) => { const l = ringOf(list); let k = 0; return () => l[k++ % l.length] }
const hole = f.outline(text(ringOf(tight)), { fill: GRAIN, hint: 'dent', shape: [[0, null], [at(TAP), null, 'stop'], [at(SET), into(dent)], [at(BLOW), into(dent), 'stop'], [at(HOME), into(deep), 'hold'], [at(GONE + .03), null], [100, null]] })
const above = f.outline(`M-30 40L70 40L70 ${M - .1}L${n + 2.3} ${M - .1}C${n + 2.2} ${M + .9} ${n - 2.2} ${M + .9} ${n - 2.3} ${M - .1}L-30 ${M - .1}Z`, { fill: '#ffffff', hint: 'seen' })
const front = [
  f.outline(`M${L} ${E}L${W} ${E}L${W} ${D - 4}C${W} ${D - 1.5} ${W - 1.5} ${D} ${W - 4.2} ${D}L${L + 4} ${D}C${L + 1.5} ${D} ${L} ${D - 1.5} ${L} ${D - 4}Z`, { fill: FRONT, hint: 'wood' }),
  f.outline('M19.6 111.4C28 108.6 38 112 49.8 110.1C51 109.9 51.2 111.5 50 111.8C39 114.9 29 111.5 19.8 111.9C19.3 111.9 19.2 111.5 19.6 111.4Z', { fill: GRAIN, hint: 'grain' }),
  f.outline('M28.6 118.3C30 116.9 42 119.2 57.2 115.7C57.7 115.6 57.8 116.1 57.3 116.3C47 121.4 35.4 119.5 29.4 119.9C28.2 120 27.8 119.1 28.6 118.3Z', { fill: GRAIN, hint: 'grain' }),
  f.outline('M7.2 116.4C11 114.2 15.6 116.3 20.8 116.2C21.3 116.2 21.3 116.8 20.9 116.9C15.8 118.7 11.8 117.2 8 118C6.6 118.3 6.1 117 7.2 116.4Z', { fill: GRAIN, hint: 'grain' }),
  f.outline('M12.4 122.7C17 121.5 23 123.6 33.6 122.5C34.2 122.4 34.3 123 33.8 123.1C25 125 17.6 123.9 12.6 123.7C11.8 123.7 11.6 122.9 12.4 122.7Z', { fill: GRAIN, hint: 'grain' })]
const sunk = timed(nailMove), board = f.group('board', { pivot: MID, move: boardMove, turn: boardTurn }, upper, hole, f.window('above', above, f.group('nail', { move: sunk }, shaft)), front, f.group('nail', { move: sunk }, head))
f.save(board, hammer)
if (process.env.SAY) console.log("keys", wood.length, view.length, move.length, turn.length, boardMove.length, boardTurn.length)
