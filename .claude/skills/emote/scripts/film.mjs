export const isMoving = (prop) =>
  prop?.a === 1 || (Array.isArray(prop?.k) && typeof prop.k[0] === 'object' && prop.k[0]?.t !== undefined)

export function pathVec({ i, o, v, c: closed }) {
  const out = [...v[0]].slice(0, 2)
  const pieces = v.length + (closed ? 1 : 0)
  for (let k = 1; k < pieces; k++) {
    const a = k - 1
    const b = k % v.length
    out.push(v[a][0] + o[a][0], v[a][1] + o[a][1], v[b][0] + i[b][0], v[b][1] + i[b][1], v[b][0], v[b][1])
  }
  return out
}

function numbersOf(value) {
  if (Array.isArray(value) && value[0]?.v) return pathVec(value[0])
  return value?.v ? pathVec(value) : [].concat(value)
}

export const still = (prop) => numbersOf(prop.k)

function curveOf([ax, ay, bx, by]) {
  const on = (a, b, t) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3
  return (x) => {
    if (x <= 0) return 0
    if (x >= 1) return 1
    let low = 0
    let high = 1
    for (let n = 0; n < 32; n++) {
      const middle = (low + high) / 2
      if (on(ax, bx, middle) < x) low = middle
      else high = middle
    }
    return on(ay, by, (low + high) / 2)
  }
}

const nth = (value, i) => (Array.isArray(value) ? value[Math.min(i, value.length - 1)] : value)
const easeOf = ({ o, i }, n = 0) => [nth(o.x, n), nth(o.y, n), nth(i.x, n), nth(i.y, n)]
const isBent = ({ to, ti }) => to && ti && [...to, ...ti].some((value) => Math.abs(value) > 0.01)

function keysOf(prop) {
  if (prop.keys) return prop.keys
  const list = prop.k
  prop.keys = list.map((key, n) => ({
    ...key,
    s: numbersOf(key.s ?? list[n - 1]?.e ?? list[n - 1]?.s),
    e: list[n + 1] ? numbersOf(list[n + 1].s ?? key.e) : null,
  }))
  return prop.keys
}

function onWay(key, share) {
  const { s, e, to, ti } = key
  const near = s.map((value, n) => value + (to[n] ?? 0))
  const far = e.map((value, n) => value + (ti[n] ?? 0))
  const point = (t) =>
    s.map(
      (value, n) =>
        (1 - t) ** 3 * value + 3 * t * (1 - t) ** 2 * near[n] + 3 * t * t * (1 - t) * far[n] + t ** 3 * e[n],
    )
  if (!key.lengths) {
    key.lengths = [[0, 0]]
    let long = 0
    let last = s
    for (let n = 1; n <= 100; n++) {
      const now = point(n / 100)
      long += Math.hypot(...now.map((value, k) => value - last[k]))
      key.lengths.push([long, n / 100])
      last = now
    }
  }
  const wanted = share * key.lengths.at(-1)[0]
  let n = 1
  while (n < 100 && key.lengths[n][0] < wanted) n++
  const [[longA, a], [longB, b]] = [key.lengths[n - 1], key.lengths[n]]
  return point(a + (b - a) * (longB > longA ? (wanted - longA) / (longB - longA) : 0))
}

function between(key, x) {
  if (key.h === 1 || !key.e) return key.s
  if (!key.o) return key.s.map((value, n) => value + (key.e[n] - value) * x)
  if (isBent(key)) return onWay(key, curveOf(easeOf(key))(x))
  return key.s.map((value, n) => value + (key.e[n] - value) * curveOf(easeOf(key, n))(x))
}

export function get(prop, time) {
  if (!isMoving(prop)) return still(prop)
  const keys = keysOf(prop)
  if (time <= keys[0].t) return keys[0].s
  if (time >= keys.at(-1).t) return keys.at(-1).s
  let n = 0
  while (keys[n + 1].t <= time) n++
  return between(keys[n], (time - keys[n].t) / (keys[n + 1].t - keys[n].t))
}

function thin(list, tolerance) {
  const keep = new Set([0, list.length - 1])
  const look = (a, b) => {
    let worst = tolerance
    let where = null
    for (let n = a + 1; n < b; n++) {
      const share = (list[n].T - list[a].T) / (list[b].T - list[a].T)
      list[n].v.forEach((value, k) => {
        const off = Math.abs(list[a].v[k] + (list[b].v[k] - list[a].v[k]) * share - value)
        if (off > worst) [worst, where] = [off, n]
      })
    }
    if (where === null) return
    keep.add(where)
    look(a, where)
    look(where, b)
  }
  look(0, list.length - 1)
  return list.filter((_, n) => keep.has(n))
}

const same = (a, b, off = 1e-6) => a.length === b.length && a.every((value, n) => Math.abs(value - b[n]) <= off)

function lean(list, tolerance) {
  const tidy = []
  for (const one of list) {
    const last = tidy.at(-1)
    if (!last || Math.abs(last.T - one.T) >= 1e-3 || !same(last.v, one.v, tolerance / 4)) tidy.push({ ...one })
    else if (one.ease) last.ease = one.ease
  }
  const needed = tidy.filter(
    ({ v }, n) => !(n && n < tidy.length - 1 && same(v, tidy[n - 1].v) && same(v, tidy[n + 1].v)),
  )
  return needed.every(({ v }) => same(v, needed[0].v, tolerance / 4)) ? [needed[0]] : needed
}

export function track(props, join, clock, [from, to], tolerance, sampled = false) {
  const value = (T) => join(props.map((prop) => get(prop, clock.at(T))))
  const moving = props.filter(isMoving)
  if (!moving.length || to <= from) return [{ T: from, v: value(from) }]

  const everyPicture = (a, b) => {
    const list = []
    for (let T = a; T < b - 1e-6; T = Math.floor(T + 1 + 1e-6)) list.push({ T, v: value(T) })
    list.push({ T: b, v: value(b - (b === to ? 1e-4 : 0)) })
    return thin(list, tolerance)
  }
  if (!clock.line || moving.length > 1 || sampled) return lean(everyPicture(from, to), tolerance)

  const [mover] = moving
  const keys = keysOf(mover)
  const filmTime = (time) => (time - clock.line[1]) / clock.line[0]
  const pose = (own) => join(props.map((prop) => (prop === mover ? own : still(prop))))
  const out = []
  if (filmTime(keys[0].t) > from) out.push({ T: from, v: value(from) })
  keys.slice(0, -1).forEach((key, n) => {
    const [a, b] = [filmTime(key.t), filmTime(keys[n + 1].t)]
    if (b <= from || a >= to) return
    const oneCurve =
      key.h === 1 ||
      !key.o ||
      [key.i.x, key.i.y, key.o.x, key.o.y].every((values) => new Set([].concat(values)).size === 1)
    if (a < from || b > to || !oneCurve || isBent(key)) {
      out.push(...everyPicture(Math.max(a, from), Math.min(b, to)))
      return
    }
    const ease = same(key.s, key.e) ? null : key.h === 1 ? 'hold' : key.o ? easeOf(key) : null
    out.push({ T: a, v: pose(key.s), ease }, { T: b, v: pose(key.e) })
  })
  return lean(out.length ? out : [{ T: from, v: value(from) }], tolerance)
}
