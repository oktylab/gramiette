// Turns a drawing that moves (Lottie) into one SVG that moves by CSS alone.
import { readFileSync } from 'node:fs'
const isMoving = (p) => p?.a === 1 || (Array.isArray(p?.k) && typeof p.k[0] === 'object' && p.k[0]?.t !== undefined)
const curve = (a, b, c, d) => (x) => { if (x <= 0) return 0; if (x >= 1) return 1; let lo = 0, hi = 1; for (let n = 0; n < 32; n++) { const t = (lo + hi) / 2; (3*a*t*(1-t)**2 + 3*c*t*t*(1-t) + t**3 < x) ? (lo = t) : (hi = t) } const t = (lo + hi) / 2; return 3*b*t*(1-t)**2 + 3*d*t*t*(1-t) + t**3 }
const at = (v, i) => (Array.isArray(v) ? v[Math.min(i, v.length - 1)] : v)
export const pathVec = (s) => { const { i, o, v } = s, out = [v[0][0], v[0][1]], n = v.length; for (let k = 1; k < n + (s.c ? 1 : 0); k++) { const a = k - 1, b = k % n; out.push(v[a][0]+o[a][0], v[a][1]+o[a][1], v[b][0]+i[b][0], v[b][1]+i[b][1], v[b][0], v[b][1]) } return out }
const raw = (s) => (Array.isArray(s) && s[0]?.v ? pathVec(s[0]) : s?.v ? pathVec(s) : [].concat(s))
const keysOf = (p) => { const k = p.k; return k.map((q, n) => ({ ...q, s: raw(q.s ?? k[n-1]?.e ?? k[n-1]?.s), e: k[n+1] ? raw(k[n+1].s ?? q.e) : null })) }
const bez = (p0, p1, p2, p3, t) => p0.map((_, n) => (1-t)**3*p0[n] + 3*t*(1-t)**2*p1[n] + 3*t*t*(1-t)*p2[n] + t**3*p3[n])
function segment(a, x) {
  if (a.h === 1 || !a.e) return a.s
  if (!a.o) return a.s.map((c, n) => c + (a.e[n] - c) * x)
  const bent = a.to && a.ti && [...a.to, ...a.ti].some((c) => Math.abs(c) > .01)
  if (bent) {
    const e = curve(at(a.o.x,0), at(a.o.y,0), at(a.i.x,0), at(a.i.y,0))(x), p1 = a.s.map((c, n) => c + (a.to[n] ?? 0)), p2 = a.e.map((c, n) => c + (a.ti[n] ?? 0))
    if (!a.arc) { let len = 0, last = a.s; a.arc = [[0, 0]]; for (let n = 1; n <= 100; n++) { const q = bez(a.s, p1, p2, a.e, n / 100); len += Math.hypot(...q.map((c, m) => c - last[m])); a.arc.push([len, n / 100]); last = q } }
    const want = e * a.arc.at(-1)[0]; let n = 1; while (n < 100 && a.arc[n][0] < want) n++; const [l0, t0] = a.arc[n-1], [l1, t1] = a.arc[n]; return bez(a.s, p1, p2, a.e, t0 + (t1 - t0) * (l1 > l0 ? (want - l0) / (l1 - l0) : 0))
  }
  return a.s.map((c, n) => c + (a.e[n] - c) * curve(at(a.o.x,n), at(a.o.y,n), at(a.i.x,n), at(a.i.y,n))(x))
}
function valueAt(p, t) { if (!p.keys) p.keys = keysOf(p); const k = p.keys; if (t <= k[0].t) return k[0].s; if (t >= k.at(-1).t) return k.at(-1).s; let n = 0; while (k[n+1].t <= t) n++; return segment(k[n], (t - k[n].t) / (k[n+1].t - k[n].t)) }
const still = (p) => raw(p.k)
export const get = (p, t) => (isMoving(p) ? valueAt(p, t) : still(p))
// Keeps only the moments between which a straight line is not good enough.
function thin(list, tol) { const keep = new Set([0, list.length - 1]), go = (a, b) => { if (b - a < 2) return; let worst = 0, w = -1; for (let n = a + 1; n < b; n++) { const x = (list[n].T - list[a].T) / (list[b].T - list[a].T); let d = 0; for (let m = 0; m < list[n].v.length; m++) d = Math.max(d, Math.abs(list[a].v[m] + (list[b].v[m] - list[a].v[m]) * x - list[n].v[m])); if (d > worst) { worst = d; w = n } } if (worst > tol) { keep.add(w); go(a, w); go(w, b) } }; go(0, list.length - 1); return list.filter((_, n) => keep.has(n)) }
const same = (a, b, e = 1e-6) => a.length === b.length && a.every((c, n) => Math.abs(c - b[n]) <= e)
// props: moving values that make one value together through `join`; clock: comp time from film time.
export function track(props, join, clock, [from, to], tol) {
  const value = (T) => join(props.map((p) => get(p, clock.at(T)))), moving = props.filter(isMoving)
  if (!moving.length || to <= from) return [{ T: from, v: value(from) }]
  const sample = (a, b) => { const l = []; for (let T = a; T < b - 1e-6; T = Math.floor(T + 1 + 1e-6)) l.push({ T, v: value(T) }); l.push({ T: b, v: value(b - (b === to ? 1e-4 : 0)) }); return thin(l, tol) }
  let out = []
  if (clock.line && moving.length === 1) {
    value(from); const k = moving[0].keys ?? (moving[0].keys = keysOf(moving[0])), inv = (t) => (t - clock.line[1]) / clock.line[0]
    if (inv(k[0].t) > from) out.push({ T: from, v: value(from) })
    for (let n = 0; n < k.length - 1; n++) {
      const a = inv(k[n].t), b = inv(k[n+1].t), q = k[n]; if (b <= from || a >= to) continue
      const flat = same(q.s, q.e), plain = q.h === 1 || !q.o || ['x', 'y'].every((c) => ['i', 'o'].every((s) => new Set([].concat(q[s][c])).size === 1)), bent = q.to && q.ti && [...q.to, ...q.ti].some((c) => Math.abs(c) > .01)
      if (a >= from && b <= to && plain && !bent) { const mk = (s) => join(props.map((p) => (p === moving[0] ? s : still(p)))); out.push({ T: a, v: mk(q.s), ease: flat ? null : q.h === 1 ? 'hold' : q.o ? [at(q.o.x,0), at(q.o.y,0), at(q.i.x,0), at(q.i.y,0)] : null }, { T: b, v: mk(q.e) }) }
      else out.push(...sample(Math.max(a, from), Math.min(b, to)))
    }
    if (!out.length) out = [{ T: from, v: value(from) }]
  } else out = sample(from, to)
  const tidy = []; for (const q of out) { const l = tidy.at(-1); if (l && Math.abs(l.T - q.T) < 1e-3 && same(l.v, q.v, tol / 4)) { if (q.ease) l.ease = q.ease; continue } tidy.push({ ...q }) }
  const lean = tidy.filter((q, n) => !(n && n < tidy.length - 1 && same(q.v, tidy[n-1].v) && same(q.v, tidy[n+1].v))); return lean.every((q) => same(q.v, lean[0].v, tol / 4)) ? [lean[0]] : lean
}
export { isMoving, still, valueAt }
