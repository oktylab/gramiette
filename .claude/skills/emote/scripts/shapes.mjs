import { pathVec } from './film.mjs'

const ROUND = 0.5523

export const times = (a, b) => [
  a[0] * b[0] + a[2] * b[1],
  a[1] * b[0] + a[3] * b[1],
  a[0] * b[2] + a[2] * b[3],
  a[1] * b[2] + a[3] * b[3],
  a[0] * b[4] + a[2] * b[5] + a[4],
  a[1] * b[4] + a[3] * b[5] + a[5],
]
export const through = (m, v) => {
  const out = []
  for (let i = 0; i < v.length; i += 2)
    out.push(m[0] * v[i] + m[2] * v[i + 1] + m[4], m[1] * v[i] + m[3] * v[i + 1] + m[5])
  return out
}
export const turned = (degrees) => {
  const angle = (degrees * Math.PI) / 180
  return [Math.cos(angle), Math.sin(angle), -Math.sin(angle), Math.cos(angle), 0, 0]
}
export const skewed = (skew, axis) =>
  times(turned(-axis), times([1, 0, Math.tan((-skew * Math.PI) / 180), 1, 0, 0], turned(axis)))

export const oval = ([[x, y], [wide, high]]) => {
  const [a, b] = [wide / 2, high / 2]
  return pathVec({
    c: true,
    v: [
      [x, y - b],
      [x + a, y],
      [x, y + b],
      [x - a, y],
    ],
    i: [
      [-a * ROUND, 0],
      [0, -b * ROUND],
      [a * ROUND, 0],
      [0, b * ROUND],
    ],
    o: [
      [a * ROUND, 0],
      [0, b * ROUND],
      [-a * ROUND, 0],
      [0, -b * ROUND],
    ],
  })
}
export const box = ([[x, y], [wide, high], [round]]) => {
  const [a, b] = [wide / 2, high / 2]
  const r = Math.min(Math.abs(round), Math.abs(a), Math.abs(b))
  const h = r * ROUND
  return pathVec({
    c: true,
    v: [
      [x + a, y - b + r],
      [x + a, y + b - r],
      [x + a - r, y + b],
      [x - a + r, y + b],
      [x - a, y + b - r],
      [x - a, y - b + r],
      [x - a + r, y - b],
      [x + a - r, y - b],
    ],
    i: [
      [0, -h],
      [0, 0],
      [h, 0],
      [0, 0],
      [0, h],
      [0, 0],
      [-h, 0],
      [0, 0],
    ],
    o: [
      [0, 0],
      [0, h],
      [0, 0],
      [-h, 0],
      [0, 0],
      [0, -h],
      [0, 0],
      [h, 0],
    ],
  })
}
export function star(kind, points) {
  const corners = kind === 1 ? points * 2 : points
  return ([p, [turn], [outer], [inner]]) => {
    const v = Array.from({ length: corners }, (_, i) => {
      const far = kind === 1 && i % 2 ? inner : outer
      const angle = ((turn - 90) * Math.PI) / 180 + (i * 2 * Math.PI) / corners
      return [p[0] + far * Math.cos(angle), p[1] + far * Math.sin(angle)]
    })
    const none = v.map(() => [0, 0])
    return pathVec({ c: true, v, i: none, o: none })
  }
}

const lengthOf = (v, i) => {
  let sum = 0
  let last = [v[i - 2], v[i - 1]]
  for (let n = 1; n <= 12; n++) {
    const now = pointAt(v, i, n / 12)
    sum += Math.hypot(now[0] - last[0], now[1] - last[1])
    last = now
  }
  return sum
}
const pointAt = (v, i, t) =>
  [0, 1].map(
    (k) =>
      (1 - t) ** 3 * v[i - 2 + k] +
      3 * t * (1 - t) ** 2 * v[i + k] +
      3 * t * t * (1 - t) * v[i + 2 + k] +
      t ** 3 * v[i + 4 + k],
  )
function piece(v, i, from, to) {
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
  const blossom = (a, b, c) => {
    const p = [-2, 0, 2, 4].map((k) => [v[i + k], v[i + k + 1]])
    const q = [mix(p[0], p[1], a), mix(p[1], p[2], a), mix(p[2], p[3], a)]
    const r = [mix(q[0], q[1], b), mix(q[1], q[2], b)]
    return mix(r[0], r[1], c)
  }
  return [blossom(from, from, from), blossom(from, from, to), blossom(from, to, to), blossom(to, to, to)]
}
export function cut(v, start, end) {
  const lengths = []
  for (let i = 2; i < v.length; i += 6) lengths.push(lengthOf(v, i))
  const whole = lengths.reduce((sum, one) => sum + one, 0)
  const [from, to] = [start * whole, end * whole]
  const out = []
  let done = 0
  lengths.forEach((length, n) => {
    const share = (value) => (length ? Math.min(1, Math.max(0, (value - done) / length)) : 0)
    const [a, b, c, d] = piece(v, 2 + n * 6, share(from), share(to))
    if (!n) out.push(...a)
    const [x, y] = out.slice(-2)
    if (share(to) > share(from)) {
      if (n && share(from) > 0) for (let k = 0; k < out.length; k += 2) out.splice(k, 2, ...a)
      out.push(...b, ...c, ...d)
    } else out.push(x, y, x, y, x, y)
    done += length
  })
  return out
}
