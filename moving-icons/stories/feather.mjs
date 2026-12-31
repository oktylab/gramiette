import { readFileSync, writeFileSync } from 'node:fs'; import { food, curves } from '../tools/stage.mjs'
const f = food('feather', { seconds: 3.4, story: 'A gust bends the feather into a hook and tears it off over the top; it comes down again, rocks on the air like a boat, sinks in one swing to the other side and unrolls when its quill finds its spot.' })
for (const p of f.parts) p.fill = p.fill.replace('svgid', 'SVGID') // the kit writes fills small, the lights keep Google's own ids
// long curves are cut in two, so that they bend truly and not only at their ends
const halve = (p) => { let q = p, again = true; while (again) { again = false; const v = [q.v[0], q.v[1]]; for (let i = 2; i < q.v.length; i += 6) { const a = [q.v[i-2], q.v[i-1]], [b, c, d] = [0, 2, 4].map((k) => [q.v[i+k], q.v[i+k+1]]); if (Math.hypot(d[0]-a[0], d[1]-a[1]) < 42) { v.push(...b, ...c, ...d); continue } again = true; const m = (x, y) => [(x[0]+y[0])/2, (x[1]+y[1])/2], ab = m(a, b), bc = m(b, c), cd = m(c, d), l = m(ab, bc), r = m(bc, cd); v.push(...ab, ...l, ...m(l, r), ...r, ...cd, ...d) } q = { ...q, v } } return q }
for (const p of f.parts) p.d = p.d.map(halve)
f.parts[1].d[0].v = f.parts[1].d[0].v.map((z, i) => z + (i >> 1) * 1e-6) // so that points Google laid on each other can still be told apart

// ---- the body: every point is known by its place along the shaft (0 the quill, 1 the tip) and beside it.
// b: how far the tip has turned against the quill, t: how much of it in the upper half alone, l: in the lower half, q: an s, s: how far the edges trail, w: how wide the vane is, h: how plainly its hollow edge is drawn. The shaft is always as long as Google drew it.
const RAD = Math.PI / 180, mix = (a, b, k) => a + (b - a) * k
const SPINE = [[121.6, 121], [112.6, 98.6], [93.2, 65.7], [75.6, 47], [55.1, 31.1], [31, 17], [6.2, 5.9]], N = 200
const LINE = (() => { const P = [[2*SPINE[0][0]-SPINE[1][0], 2*SPINE[0][1]-SPINE[1][1]], ...SPINE, [2*SPINE.at(-1)[0]-SPINE.at(-2)[0], 2*SPINE.at(-1)[1]-SPINE.at(-2)[1]]], fine = []; for (let i = 1; i < P.length - 2; i++) for (let k = 0; k < 100; k++) { const t = k / 100; fine.push([0, 1].map((c) => { const [a, b, d, e] = [P[i-1][c], P[i][c], P[i+1][c], P[i+2][c]]; return .5 * (2*b + (d-a)*t + (2*a-5*b+4*d-e)*t*t + (3*b-a-3*d+e)*t**3) })) } fine.push(SPINE.at(-1))
  let at = [0]; for (let i = 1; i < fine.length; i++) at.push(at[i-1] + Math.hypot(fine[i][0]-fine[i-1][0], fine[i][1]-fine[i-1][1])); const S = at.at(-1), out = []; let j = 0; for (let i = 0; i <= N; i++) { const s = S * i / N; while (j < at.length - 2 && at[j+1] < s) j++; const k = (s - at[j]) / (at[j+1] - at[j]); out.push([mix(fine[j][0], fine[j+1][0], k), mix(fine[j][1], fine[j+1][1], k)]) }
  let a = out.slice(1).map((p, i) => Math.atan2(p[1]-out[i][1], p[0]-out[i][0])).map((x) => (x > 0 ? x - 2*Math.PI : x)); for (let r = 0; r < 60; r++) a = a.map((x, i) => (a[Math.max(0, i-1)] + x + a[Math.min(N-1, i+1)]) / 3); return { a, step: S / N } })()
const walk = (turn, len) => { let p = [...SPINE[0]]; const pts = [p], a = LINE.a.map((x, i) => x + turn((i + .5) / N)); a.forEach((x) => { p = [p[0] + Math.cos(x)*LINE.step*len, p[1] + Math.sin(x)*LINE.step*len]; pts.push(p) }); return { pts, a } }
const on = (line, u) => { const q = u * N, i = Math.max(0, Math.min(N - 1, Math.floor(q))), k = q - i, w = q - .5, j = Math.max(0, Math.min(N - 2, Math.floor(w))), h = Math.max(0, Math.min(1, w - j)); return [mix(line.pts[i][0], line.pts[i+1][0], k), mix(line.pts[i][1], line.pts[i+1][1], k), mix(line.a[j], line.a[j+1], h)] }
const REST = walk(() => 0, 1), known = new Map()
const Q = [...SPINE[0]]
const place = (x, y) => { const key = x + ',' + y; if (known.has(key)) return known.get(key); let u = .5, best = 1e9; for (let i = 0; i <= N; i++) { const d = Math.hypot(REST.pts[i][0]-x, REST.pts[i][1]-y); if (d < best) { best = d; u = i / N } } for (let r = 0; r < 30; r++) { const [a, b, t] = on(REST, u); u += .7 * ((x-a)*Math.cos(t) + (y-b)*Math.sin(t)) / (LINE.step * N) } const [a, b, t] = on(REST, u), n = -(x-a)*Math.sin(t) + (y-b)*Math.cos(t); known.set(key, [u, n]); return [u, n] }
const FLAT = { b: 0, t: 0, l: 0, q: 0, w: 1, len: 1, s: 0, h: 0 }
const step = (x) => { x = Math.max(0, Math.min(1, x)); return x*x*(3-2*x) }
// where the middle of the shaft lies at rest; every bent shape is laid over it as well as it can, so that shape and light keep to the feather
const mean = (pts) => { let x = 0, y = 0; for (const p of pts) { x += p[0]; y += p[1] } return [x / pts.length, y / pts.length] }
const M0 = mean(REST.pts)
const lay = (pts) => { const m = mean(pts); let s = 0, c = 0; pts.forEach((p, i) => { const a = [p[0]-m[0], p[1]-m[1]], b = [REST.pts[i][0]-M0[0], REST.pts[i][1]-M0[1]]; c += a[0]*b[0] + a[1]*b[1]; s += a[0]*b[1] - a[1]*b[0] }); const r = Math.atan2(s, c), C = Math.cos(r), S = Math.sin(r); return { r, f: ([x, y]) => [M0[0] + C*(x-m[0]) - S*(y-m[1]), M0[1] + S*(x-m[0]) + C*(y-m[1])] } }
const bentLine = (p) => { p = { ...FLAT, ...p }; const line = walk((u) => RAD * (p.b * u ** 1.15 + p.t * Math.max(0, (u - .5) / .5) ** 1.5 + p.l * step(u / .55) + p.q * Math.sin(u * Math.PI * 2)), p.len), k = lay(line.pts); return { pts: line.pts.map(k.f), a: line.a.map((x) => x + k.r) } }
const same = (p) => Object.keys(FLAT).every((k) => (p[k] ?? FLAT[k]) === FLAT[k])
// extra: how far the down trails on its own (moves it round the shaft)
const pose = (p, down = 0) => { p = { ...FLAT, ...p }; if (same(p) && !down) return (x, y) => [x, y]; const line = bentLine(p); return (x, y) => { let [u, n] = place(x, y); const far = Math.max(0, Math.abs(n) - 3) / 20, v = u - (p.s * far ** 1.4 + down * far ** 1.2) * .1, [a, b, t] = on(line, v), wide = Math.sign(n) * (Math.min(3, Math.abs(n)) + Math.max(0, Math.abs(n) - 3) * p.w); return [a - Math.sin(t) * wide, b + Math.cos(t) * wide] } }
const quill = (p) => (same(p) ? Q : bentLine(p).pts[0]), tip = (p) => bentLine(p).pts[N]

// ---- how it bends through the loop: [moment, pose, the down's own trailing]
const TORN = 14.5, OUT = 22, IN = 23, LEAN = 55, LED = 62, TOUCH = 73
const BODY = [
  [0, {}, 0], [3, {}, 0],
  [6.5, { b: 8 }, .8],
  [10.5, { b: -28, t: -40, s: -.15 }, .9],
  [14.5, { b: -64, t: -58, s: -.1 }, .8],
  [18.5, { b: -90, t: -50, h: .1 }, .6, 'cut'],
  [OUT, { b: -90, t: -50, h: .1 }, .6, 'cut'],
  [IN, { b: -34 }, .65],
  [30.5, { b: -106, h: .15 }, .4],
  [34.5, { b: -127, h: .15 }, .5],
  [38.5, { b: -116, h: .15 }, 1.1],
  [54, { b: -135, w: .92, h: .45 }, .4],
  [60, { b: -132, w: .92, h: .5 }, .35],
  [66.5, { b: -92, w: .93, h: .3 }, .35],
  [TOUCH, { b: -59, w: .95 }, .45],
  [77.5, { b: -34 }, .65],
  [86.5, { b: 8 }, .1],
  [95, {}, 0], [100, {}, 0]]
// ---- how far the whole has turned (0 as Google drew it, 135 lying on its back like a little boat, the quill on the left) and, in the air, where the middle of its vane is
const TURN = [[0, 0], [3, 0], [6.5, 1], [10.5, -9.5], [14.5, -18], [18.5, -8], [22, 0]]
const TURN2 = [[IN, 86], [27, 113], [30.5, 133], [34.5, 149], [38.5, 139], [46.5, 106], [54, 66], [60, 34], [66.5, 2], [69.5, -5], [73.5, -10], [79, -5.5], [86.5, 1], [95, 0], [100, 0]]
const AWAY = [[TORN, 0, 0], [16.5, -9, -15], [18.5, -22, -53], [20.5, -34, -125], [22, -40, -190]]
const AIR = [[IN, 96, -90], [27, 83.5, 17], [30.5, 72, 42], [34.5, 65, 52.2], [38.5, 67.5, 54.5], [46.5, 79, 58.2], [54, 85, 59], [60, 85, 55]]
const LAND = [[54, 28, 97], [58, 48, 114], [62, 75, 122], [66, 99, 125], [69.5, 113, 124], [TOUCH, 121.6, 121]]
const smooth = (K, c = 1) => (t) => { if (t <= K[0][0]) return K[0][c]; if (t >= K.at(-1)[0]) return K.at(-1)[c]; let i = 0; while (K[i+1][0] < t) i++; const d = (j) => (K[j+1][c] - K[j][c]) / (K[j+1][0] - K[j][0]), v = (j) => { if (j === 0) return K[0][0] === IN ? d(0) : 0; if (j === K.length - 1) return K[j][0] === OUT ? d(j-1) : 0; const a = d(j-1), b = d(j); return a * b <= 0 ? 0 : 2 * a * b / (a + b) }, h = K[i+1][0] - K[i][0], s = (t - K[i][0]) / h; return K[i][c]*(1+2*s)*(1-s)**2 + v(i)*h*s*(1-s)**2 + K[i+1][c]*s*s*(3-2*s) + v(i+1)*h*s*s*(s-1) }
// between two shapes it runs on at the speed it has: no stop at a key unless it turns back there
const lines = BODY.map(([, p]) => bentLine(p).pts.filter((_, i) => i % 10 === 0).flat()), gap = (i) => lines[i+1].map((v, k) => v - lines[i][k]), size = (v) => Math.hypot(...v)
const pace = BODY.map((k, i) => { if (!i || i === BODY.length - 1 || k[3] || k[4] || BODY[i-1][3]) return 0; const a = gap(i-1), b = gap(i), A = size(a), B = size(b); if (A < 1 || B < 1) return 0; const c = Math.max(0, a.reduce((s, v, j) => s + v*b[j], 0) / A / B), va = A / (k[0] - BODY[i-1][0]), vb = B / (BODY[i+1][0] - k[0]); return c * 2 * va * vb / (va + vb) })
const alike = (i) => (BODY[i][0] === IN ? BODY.findIndex((k) => k[0] === 77.5) : i) // it comes in as it will open at the end: one drawing, one pace, written once
const slope = (i) => { i = alike(i); const L = size(gap(i)), h = BODY[i+1][0] - BODY[i][0]; return L < 1 ? [0, 0] : [Math.min(3, pace[i] * h / L), Math.min(3, pace[i+1] * h / L)] }
const short = (x) => String(+x.toFixed(2)).replace(/^0\./, '.')
const flow = BODY.map((k, i) => { if (i === BODY.length - 1) return; if (k[3]) return 'hold'; const [a, b] = slope(i), n = 'flow' + alike(i); curves[n] = `cubic-bezier(.33,${short(a / 3)},.67,${short(1 - b / 3)})`; return n })
const inside = (t) => { let i = 0; while (i < BODY.length - 2 && BODY[i+1][0] <= t) i++; const s = (t - BODY[i][0]) / (BODY[i+1][0] - BODY[i][0]); if (BODY[i][3]) return [i, 0]; const [a, b] = slope(i); return [i, a*s*(1-s)**2 + s*s*(3-2*s) + b*s*s*(s-1)] }
const foot = (t) => { const [i, k] = inside(t), a = quill(BODY[i][1]), b = quill(BODY[i+1][1]); return [mix(a[0], b[0], k), mix(a[1], b[1], k)] }
const spinOut = smooth(TURN), spinIn = smooth(TURN2), offX = smooth(AWAY, 1), offY = smooth(AWAY, 2), inX = smooth(AIR, 1), inY = smooth(AIR, 2), landX = smooth(LAND, 1), landY = smooth(LAND, 2)
const heavy = BODY.map(([, p]) => { const g = pose(p), v = f.parts[1].d[0].v, r = []; for (let i = 0; i < v.length; i += 6) r.push(g(v[i], v[i+1])); let A = 0, x = 0, y = 0; r.forEach((a, i) => { const b = r[(i+1) % r.length], q = a[0]*b[1] - b[0]*a[1]; A += q; x += q*(a[0]+b[0]); y += q*(a[1]+b[1]) }); return [x / 3 / A - M0[0], y / 3 / A - M0[1]] })
// in the air the middle leads; the quill takes over softly as it comes to its spot
const flight = (t) => { const r = t <= OUT ? spinOut(t) : spinIn(t), q = foot(t), c = Math.cos(r*RAD), s = Math.sin(r*RAD), at = [M0[0] + c*(q[0]-M0[0]) - s*(q[1]-M0[1]), M0[1] + s*(q[0]-M0[0]) + c*(q[1]-M0[1])], to = t <= TORN || t >= TOUCH ? Q : t > LEAN ? [landX(t), landY(t)] : [Q[0] + offX(t), Q[1] + offY(t)], own = [to[0]-at[0], to[1]-at[1]]; if (t <= OUT || t >= TOUCH) return [...own, r]; const k = step((t - LEAN) / (LED - LEAN)), [i, w] = inside(t), hx = mix(heavy[i][0], heavy[i+1][0], w), hy = mix(heavy[i][1], heavy[i+1][1], w); return [mix(inX(t) - M0[0] - c*hx + s*hy, own[0], k), mix(inY(t) - M0[1] - s*hx - c*hy, own[1], k), r] }
const every = []; for (let t = 3; t < 95; t += .5) if (t <= OUT || t >= IN) every.push(t); every.push(0, OUT, IN, 95, 100); every.sort((a, b) => a - b)
// moments that lie on a straight line between their neighbours are left out
const all = every.map((t) => [t, ...flight(t)]), kept = [0]; while (kept.at(-1) < all.length - 1) { let i = kept.at(-1), j = i + 1; const fits = (e) => { for (let m = i + 1; m < e; m++) { const k = (all[m][0]-all[i][0]) / (all[e][0]-all[i][0]); for (let c = 1; c < 4; c++) if (Math.abs(mix(all[i][c], all[e][c], k) - all[m][c]) > (all[i][0] >= TORN && all[i][0] < TOUCH ? .7 : .33)) return false } return !all.slice(i + 1, e).some((m) => [3, OUT, IN, TORN, TOUCH].includes(m[0])) }; while (j < all.length - 1 && fits(j + 1)) j++; kept.push(j) }
const track = kept.map((i) => [all[i][0], ...all[i].slice(1).map((v) => +v.toFixed(1))])
// a bent outline stays soft where Google's is: where two curves meet almost in one line, they meet in one line
const soft = (d, fn, fine, full) => { const seen = new Map(), key = (x, y) => x + ',' + y; for (const o of d) { const v = o.v, n = (v.length - 2) / 6, P = (i) => fn(v[2*i], v[2*i+1]), put = (i, p) => seen.set(key(v[2*i], v[2*i+1]), p.map((z) => Math.round(z * fine) / fine)); for (let i = 0; i <= 3*n; i++) if (!seen.has(key(v[2*i], v[2*i+1]))) put(i, P(i))
  for (let j = 0; j < n; j++) { const a = j * 3, pre = j ? a - 1 : 3*n - 1, A = P(a), B = P(pre), C = P(a + 1), u = [A[0]-B[0], A[1]-B[1]], w = [C[0]-A[0], C[1]-A[1]], U = Math.hypot(...u), W = Math.hypot(...w); if (U < .6 || W < .6) continue; const cos = (u[0]*w[0] + u[1]*w[1]) / U / W; if (cos < (full ? .5 : .86)) continue; let t = [u[0]/U + w[0]/W, u[1]/U + w[1]/W]; const T = Math.hypot(...t); t = t.map((z) => z / T); const reach = (i, l) => { const E = P(i), far = Math.hypot(E[0]-A[0], E[1]-A[1]); return far > 14 && full && Math.min(U, W) > (place(v[2*a], v[2*a+1])[0] < .7 ? 1.5 : 4) ? Math.max(l, far * .36) : l }, UU = reach(j ? a - 3 : 3*n - 3, U), WW = reach(a + 3, W); put(pre, [A[0] - t[0]*UU, A[1] - t[1]*UU]); put(a + 1, [A[0] + t[0]*WW, A[1] + t[1]*WW]) } }
  return (x, y) => seen.get(key(x, y)) }
// ---- the hollow edge, from the lower notch to the quill: Google draws it in pieces, which shows as an elbow once it bends. Bent, it is one long even curve; the notch above it is a short open wedge, and in the hook before it flies (shut) the barbs lie together there
const EDGE = [[.794, -29.7], [.60, -33.2], [.385, -33.6], [.235, -22.5], [.165, -.1]], LONG = LINE.step * N
const even = (() => { const P = EDGE.map(([u, n]) => [u * LONG, n]), t = [0]; for (let i = 1; i < P.length; i++) t.push(t[i-1] + Math.hypot(P[i][0]-P[i-1][0], P[i][1]-P[i-1][1])); const m = P.map(() => [0, 0]), n = P.length - 1
  const D = [0, 1].map((c) => { const lo = [], di = [], up = [], r = []; for (let i = 0; i <= n; i++) { if (i === 0) { lo.push(0); di.push(2); up.push(1); r.push(3 * (P[1][c]-P[0][c]) / t[1]) } else if (i === n) { lo.push(1); di.push(2); up.push(0); r.push(3 * (P[n][c]-P[n-1][c]) / (t[n]-t[n-1])) } else { const h = t[i]-t[i-1], k = t[i+1]-t[i]; lo.push(k); di.push(2*(h+k)); up.push(h); r.push(3 * (k*(P[i][c]-P[i-1][c])/h + h*(P[i+1][c]-P[i][c])/k)) } } for (let i = 1; i <= n; i++) { const w = lo[i] / di[i-1]; di[i] -= w * up[i-1]; r[i] -= w * r[i-1] } const x = []; for (let i = n; i >= 0; i--) x[i] = (r[i] - (i < n ? up[i]*x[i+1] : 0)) / di[i]; return x })
  return { t, at: (s) => { let i = 0; while (i < n - 1 && s > t[i+1]) i++; const h = t[i+1]-t[i], k = (s-t[i]) / h; return [0, 1].map((c) => (P[i][c]*(1+2*k)*(1-k)**2 + D[c][i]*h*k*(1-k)**2 + P[i+1][c]*k*k*(3-2*k) + D[c][i+1]*h*k*k*(k-1))) } } })()
// the one curve with a single swing in it that lies nearest to a row of points
const one = (S, round = 0) => { const at = [0]; for (let i = 1; i < S.length; i++) at.push(at[i-1] + Math.hypot(S[i][0]-S[i-1][0], S[i][1]-S[i-1][1])); let T = at.map((x) => x / at.at(-1)); const A = S[0], D = S.at(-1); let b, c
  const point = (t) => [0, 1].map((k) => A[k]*(1-t)**3 + 3*b[k]*t*(1-t)**2 + 3*c[k]*t*t*(1-t) + D[k]*t**3)
  for (let r = 0; r < 12; r++) { let p = 0, q = 0, w = 0; const x = [0, 0], y = [0, 0]; T.forEach((t, i) => { const m = 3*t*(1-t)**2, n = 3*t*t*(1-t); p += m*m; q += m*n; w += n*n; for (const k of [0, 1]) { const e = S[i][k] - A[k]*(1-t)**3 - D[k]*t**3; x[k] += m*e; y[k] += n*e } }); const det = p*w - q*q; b = [0, 1].map((k) => (x[k]*w - y[k]*q) / det); c = [0, 1].map((k) => (y[k]*p - x[k]*q) / det); T = T.map((t, i) => { if (!i || i === T.length - 1) return t; let z = t, best = 1e9; for (let u = Math.max(0, t - .05); u <= Math.min(1, t + .05); u += .005) { const v = point(u), d = Math.hypot(v[0]-S[i][0], v[1]-S[i][1]); if (d < best) { best = d; z = u } } return z }) }
  // round: how far it is drawn towards the plain hollow of a parabola
  { const m = [0, 1].map((k) => (3*b[k] + 3*c[k] - A[k] - D[k]) / 4); b = [0, 1].map((k) => mix(b[k], mix(A[k], m[k], 2/3), round)); c = [0, 1].map((k) => mix(c[k], mix(D[k], m[k], 2/3), round)) }
  return { at: point, way: (t) => [0, 1].map((k) => 3*(b[k]-A[k])*(1-t)**2 + 6*(c[k]-b[k])*t*(1-t) + 3*(D[k]-c[k])*t*t) } }
const NOTCH = { 33: [.832, -28], 34: [.832, -28], 35: [.812, -26.8], 36: [.8, -25.6], 37: [.792, -24.8], 38: [.782, -23.7], 39: [.777, -24.2], 40: [.772, -24.7], 41: [.77, -26], 42: [.768, -27.2], 43: [.766, -28.4], 44: [.764, -30.2], 45: [.764, -30.2] }
const vane = (d, p, fine) => { const q = { ...FLAT, ...p }, base = soft(d, pose(p, 0), fine, Math.abs(q.b) > 60), line = bentLine(p), much = step((Math.abs(q.b) + Math.abs(q.t)) / 40), shut = step(-q.t / 40), hook = q.b < 0 ? step((-q.b - q.t * .6 - 20) / 60) : 0, rest = d[0].v, now = new Map(), key = (i) => rest[2*i] + ',' + rest[2*i+1]
  const lay = (u, n) => { const far = Math.max(0, Math.abs(n) - 3) / 20, [a, b, t] = on(line, u - q.s * far ** 1.4 * .1), wide = Math.sign(n) * (Math.min(3, Math.abs(n)) + Math.max(0, Math.abs(n) - 3) * q.w); return [a - Math.sin(t)*wide, b + Math.cos(t)*wide] }, set = (i, z, k) => { const o = base(rest[2*i], rest[2*i+1]); now.set(key(i), [mix(o[0], z[0], k), mix(o[1], z[1], k)].map((c) => Math.round(c * fine) / fine)) }
  if (hook) for (let i = 33; i <= 45; i++) { const [u, n] = place(rest[2*i], rest[2*i+1]); const z = (i - 33) / 12, [nu, nn] = NOTCH[i]; set(i, lay(mix(u, mix(nu, mix(.832, .764, z), shut), hook), mix(n, mix(nn, mix(-28, -30.2, z), shut), hook)), 1) }
  const shift = mix(0, NOTCH[45][0] - EDGE[0][0], hook), P = (k) => { const s = k * even.t[4], [x, n] = even.at(s), z = (1 - k) ** 3; return lay(x / LONG + shift * z, n - .5 * hook * z) }, B = one(Array.from({ length: 61 }, (_, i) => P(i / 60)), q.h), cut = [0, .27, .52, .76, 1]
  for (let j = 0; j < 4; j++) { const A = B.at(cut[j]), E = B.at(cut[j+1]), da = B.way(cut[j]), de = B.way(cut[j+1]), h = (cut[j+1] - cut[j]) / 3, i = 45 + 3*j; set(i + 1, [A[0] + da[0]*h, A[1] + da[1]*h], much); set(i + 2, [E[0] - de[0]*h, E[1] - de[1]*h], much); if (j < 3) set(i + 3, E, much); if (!j) set(i, A, much) }
  return (x, y) => now.get(x + ',' + y) ?? base(x, y) }
const shapes = (i) => BODY.map(([t, p, d], j) => { const rest = !Object.keys(p).length, own = i ? 0 : d; return [t, rest && !own ? pose({}) : i === 1 ? vane(f.parts[1].d, p, 10) : soft(f.parts[i].d, pose(p, own), 10, false), ...(flow[j] ? [flow[j]] : [])] })
if (process.argv[2] === 'edges') { const step = +(process.argv[3] ?? 2); let was; for (let t = 0; t <= 100; t += step) { const all = [], [i, k] = inside(t), g = pose(BODY[i][1], 0), h = pose(BODY[i+1][1], 0), gd = pose(BODY[i][1], BODY[i][2]), hd = pose(BODY[i+1][1], BODY[i+1][2]), [x, y, r] = flight(t), c = Math.cos(r*RAD), s = Math.sin(r*RAD); let area = 0, cx = 0, cy = 0; const put = (z) => [M0[0] + x + c*(z[0]-M0[0]) - s*(z[1]-M0[1]), M0[1] + y + s*(z[0]-M0[0]) + c*(z[1]-M0[1])]
  f.parts.forEach((o, n) => { for (const w of o.d) { const run = []; for (let j = 0; j < w.v.length; j += 6) { const u = (n ? g : gd)(w.v[j], w.v[j+1]), v = (n ? h : hd)(w.v[j], w.v[j+1]); run.push(put([mix(u[0], v[0], k), mix(u[1], v[1], k)])) } all.push(...run); if (n === 1) for (let j = 0; j < run.length; j++) { const a = run[j], b = run[(j+1) % run.length], q = a[0]*b[1] - b[0]*a[1]; area += q; cx += q*(a[0]+b[0]); cy += q*(a[1]+b[1]) } } })
  const la = bentLine(BODY[i][1]).pts, lb = bentLine(BODY[i+1][1]).pts, L = la.map((p, j) => [mix(p[0], lb[j][0], k), mix(p[1], lb[j][1], k)]); let len = 0; for (let j = 1; j < L.length; j++) len += Math.hypot(L[j][0]-L[j-1][0], L[j][1]-L[j-1][1]); const xs = all.filter((z) => z[1] > -1).concat(all.some((z) => z[1] > -1) ? [] : [[64, 0]]).map((z) => z[0]), ys = all.map((z) => z[1]), z = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)].map(Math.round), qq = put(foot(t)).map(Math.round), tt = put(L.at(-1)).map(Math.round)
  console.log(t.toFixed(1).padStart(5), 'x', z[0], z[1], 'y', z[2], z[3], ' middle', Math.round(cx / 3 / area), Math.round(cy / 3 / area), ' quill', ...qq, ' tip', ...tt, ' length', len.toFixed(0), t > OUT && t <= TOUCH ? ` room ${1-z[0]} ${127-z[1]}  ${1-z[2]} ${127-z[3]}` : '', z[0] < 0 || z[2] < 0 || z[1] > 128 || z[3] > 128 ? ' out' : '') } process.exit() }
const both = (i, k) => { const a = shapes(i), own = f.parts[k].d[0].v; own.forEach((z, j) => { own[j] = z + 1e-7 }); const c = shapes(k), mine = new Set(); for (let j = 0; j < own.length; j += 2) mine.add(own[j] + ',' + own[j+1]); return f.outline([...f.parts[i].d, ...f.parts[k].d], { fill: f.parts[i].fill, hint: 'spots', shape: a.map((q, j) => [q[0], (x, y) => (mine.has(x + ',' + y) ? c : a)[j][1](x, y), ...q.slice(2)]) }) }
const drawn = [0, 1, 2, 4, 6].map((i) => (i === 2 || i === 4 ? both(i, i + 1) : f.part(i, { shape: shapes(i), hint: i === 0 ? 'down' : i === 1 ? 'vane' : 'shaft' })))
f.save(f.group('flight', { pivot: M0, move: track.map(([t, x, y]) => [t, x, y, t === OUT ? 'hold' : 'even']), turn: track.map(([t, , , r]) => [t, r, t === OUT ? 'hold' : 'even']) }, ...drawn))
// moments that show the same drawing are written once
{ const file = new URL('../raw/feather.svg', import.meta.url).pathname, s = readFileSync(file, 'utf8').replace(/(@keyframes [\w-]+ \{\n)([\s\S]*?)(\n\}(?=\n))/g, (_, a, b, c) => { const m = new Map(); for (const l of b.split('\n')) { const i = l.indexOf(' {'), k = l.slice(i), same = l.startsWith('100%') ? [...m.keys()].find((x) => x.startsWith(k.slice(0, -2) + ';')) ?? k : k; m.set(same, [...(m.get(same) ?? []), l.slice(0, i)]) } return a + [...m].map(([k, v]) => v.join(', ') + k).join('\n') + c }); writeFileSync(file, s); console.log((s.length / 1000).toFixed(1), 'thousand bytes') }
