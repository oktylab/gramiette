import { get, isMoving, still, track } from './film.mjs'
import { box, cut, oval, skewed, star, through, times, turned } from './shapes.mjs'
import { commandsOf, pathText, round3 } from './outline.mjs'

const NONE = { a: 0, k: 0 }
const ZERO = { a: 0, k: [0, 0] }
const WHOLE = { a: 0, k: [100, 100] }
const ID = [1, 0, 0, 1, 0, 0]
const FAR = 8192
const HAIR = 0.24
const BLENDS =
  'normal multiply screen overlay darken lighten color-dodge color-burn hard-light soft-light difference exclusion hue saturation color luminosity'.split(
    ' ',
  )

const round1 = (value) => +(+value).toFixed(1)
const round2 = (value) => +(+value).toFixed(2)
const slug = (text) =>
  (text ?? '')
    .toLowerCase()
    .replace(/[^a-z]+/g, '-')
    .replace(/^-|-$/g, '') || 'part'
const placesOf = (k) => (k.p?.s ? [k.p.x, k.p.y] : [k.p ?? ZERO])
const turnOf = (k) => k.r ?? k.rz ?? NONE
const propsOf = (k) => [k.a ?? ZERO, k.s ?? WHOLE, turnOf(k), k.sk ?? NONE, k.sa ?? NONE, ...placesOf(k)]
const movesIn = (k) => propsOf(k).some(isMoving)
function matrixOf([a, s, r, sk, sa, ...p]) {
  const [x, y] = p.flat()
  const place = times([1, 0, 0, 1, x, y], turned(r[0]))
  const lean = sk[0] ? times(place, skewed(sk[0], sa[0])) : place
  return times(lean, [s[0] / 100, 0, 0, s[1] / 100, (-a[0] * s[0]) / 100, (-a[1] * s[1]) / 100])
}
const standing = (k) => matrixOf(propsOf(k).map(still))

const hexOf = (colour) =>
  `#${colour
    .slice(0, 3)
    .map((value) =>
      Math.round(Math.min(1, Math.max(0, value > 1 ? value / 255 : value)) * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`

const LINK = /^var \$bm_rt;\s*\$bm_rt = thisComp\.layer\('([^']+)'\)((?:\.content\('[^']+'\))+)\.path;$/
function linked(layers, prop) {
  const found = LINK.exec(prop.x ?? '')
  if (!found) return null
  let items = layers.find(({ nm }) => nm === found[1])?.shapes
  let last
  for (const [, name] of found[2].matchAll(/\.content\('([^']+)'\)/g)) {
    last = items?.find(({ nm }) => nm === name)
    items = last?.it
  }
  return last?.ks ?? null
}
function evenOut(prop) {
  if (!isMoving(prop)) return
  const shapes = prop.k.flatMap(({ s, e }) => [s, e].filter(Boolean).flatMap((one) => [].concat(one)))
  const most = Math.max(...shapes.map(({ v }) => v.length))
  const closed = shapes.some(({ c }) => c)
  for (const shape of shapes) {
    shape.c = closed
    while (shape.v.length < most) {
      const last = shape.v.length - 1
      shape.v.push([...shape.v[last]])
      shape.i.push([0, 0])
      shape.o.push(shape.o[last])
      shape.o[last] = [0, 0]
    }
  }
}
function followLinks(layers, notes) {
  const visit = (items) => {
    for (const it of items) {
      if (it.it) visit(it.it)
      if (it.ty !== 'sh') continue
      evenOut(it.ks)
      if (typeof it.ks.x !== 'string') continue
      const target = linked(layers, it.ks)
      if (target && target !== it.ks) it.ks = typeof target.x === 'string' ? (linked(layers, target) ?? target) : target
      else notes.add('an outline that follows another by a formula')
    }
  }
  for (const { shapes, masksProperties } of layers) {
    if (shapes) visit(shapes)
    for (const { pt } of masksProperties ?? []) evenOut(pt)
  }
}

export function convert(film, name) {
  const [FROM, TO] = [film.ip, film.op]
  const comps = Object.fromEntries((film.assets ?? []).map((one) => [one.id, one.layers]))
  const fine = 1024 / film.w
  const precision = Math.max(1, Math.round(fine))
  const tolerance = 1.6 / fine
  const rules = new Map()
  const movements = new Map()
  const defs = []
  const used = {}
  const notes = new Set()
  for (const layers of [film.layers, ...Object.values(comps)]) followLinks(layers ?? [], notes)
  let forced = null
  let refill = null

  const label = (hint) => {
    const wanted = `${name}-${slug(hint)}`
    used[wanted] = (used[wanted] ?? 0) + 1
    return used[wanted] > 1 ? `${wanted}-${used[wanted]}` : wanted
  }
  const rule = (body, hint) => {
    if (!rules.has(body)) rules.set(body, label(hint))
    return rules.get(body)
  }
  const classOf = (css, running, hint) => {
    const all = running.length ? [...css, `animation: ${running.join(', ')}`] : css
    return all.length ? ` class="${rule(all.join('; '), hint)}"` : ''
  }
  const curveOf = (ease) =>
    ease === 'hold'
      ? 'steps(1, end)'
      : ease
        ? `cubic-bezier(${ease.map((x) => String(round2(x)).replace(/^(-?)0\./, '$1.')).join(',')})`
        : 'linear'

  function motion(property, keys, write, hint) {
    if (keys.length === 1) return null
    const percent = (time) => Math.max(0, Math.min(100, ((time - FROM) / (TO - FROM)) * 100))
    const list = keys.map(({ T, v, ease }) => ({ at: round2(percent(T)), text: write(v), curve: curveOf(ease) }))
    for (let i = 1; i < list.length; i++) if (list[i].at <= list[i - 1].at) list[i].at = round2(list[i - 1].at + 0.01)
    for (let i = list.length - 1, most = 100; i >= 0 && list[i].at > most; i--, most -= 0.01) list[i].at = round2(most)
    if (list.every(({ text }) => text === list[0].text)) return null
    const stays = (i) => i === list.length - 1 || list[i + 1].text === list[i].text
    const count = new Map()
    list.forEach(({ curve }, i) => !stays(i) && count.set(curve, (count.get(curve) ?? 0) + 1))
    const usual = [...count].sort((a, b) => b[1] - a[1])[0][0]
    const says = new Map()
    const say = (text, i) => {
      const moments = [list[i].at]
      if (!i && list[i].at > 0) moments.unshift(0)
      if (i === list.length - 1 && list[i].at < 100) moments.push(100)
      says.set(text, [...(says.get(text) ?? []), ...moments])
    }
    const plainOf = new Map()
    list.forEach(({ text, curve }, i) => {
      if (stays(i)) return
      const whole = `${property}:${text}${curve === usual ? '' : `;animation-timing-function:${curve}`}`
      if (!plainOf.has(text)) plainOf.set(text, whole)
      say(whole, i)
    })
    list.forEach(({ text }, i) => stays(i) && say(plainOf.get(text) ?? `${property}:${text}`, i))
    const body = [...says].map(([text, moments]) => `${moments.map((at) => `${at}%`).join(',')}{${text}}`).join('\n')
    if (!movements.has(body)) movements.set(body, label(hint))
    return `${movements.get(body)} var(--time) ${usual}`
  }

  const maskOf = (content, { inverted = false, light = false, hint = 'window' } = {}) => {
    const id = label(hint)
    const area = `x="${-FAR}" y="${-FAR}" width="${FAR * 2 + film.w}" height="${FAR * 2 + film.h}"`
    const ground = inverted ? `<rect ${area} fill="#ffffff"/>` : ''
    defs.push(
      `<mask id="${id}" maskUnits="userSpaceOnUse" ${area} style="mask-type: ${inverted || light ? 'luminance' : 'alpha'}">${ground}${content}</mask>`,
    )
    return id
  }
  const masked = (id, inside) => `<g mask="url(#${id})">${inside}</g>`
  const painted = (colour, draw) => {
    const before = forced
    forced = colour
    const out = draw()
    forced = before
    return out
  }

  const matrixText = (m) =>
    m.every((value, i) => Math.abs(value - ID[i]) < 1e-6)
      ? ''
      : ` transform="matrix(${m.map((value, i) => (i < 4 ? round3(value) : round1(value))).join(' ')})"`

  function wrap(k, clock, win, hint, inside) {
    if (!movesIn(k)) {
      const text = matrixText(standing(k))
      return text ? `<g${text}>${inside}</g>` : inside
    }
    const css = { outer: [], inner: [] }
    const running = { outer: [], inner: [] }
    const lean = still(k.sk ?? NONE)[0] || isMoving(k.sk)
    if (isMoving(k.sk) || isMoving(k.sa)) notes.add('a skew that moves stands still')
    const one = (where, property, keys, write, plain) => {
      const text = motion(property, keys, write, `${hint}-${property}`)
      if (text) running[where].push(text)
      else if (write(keys[0].v) !== plain) css[where].push(`${property}: ${write(keys[0].v)}`)
    }
    const point = (v) => `${round1(v[0])}px ${round1(v[1])}px`
    const near = 0.25 / fine
    one(
      'outer',
      'translate',
      track(placesOf(k), (v) => v.flat().slice(0, 2), clock, win, near),
      point,
      '0px 0px',
    )
    one(
      'outer',
      'rotate',
      track([turnOf(k)], (v) => v[0].slice(0, 1), clock, win, 0.08),
      (v) => `${round2(v[0])}deg`,
      '0deg',
    )
    const scale = track([k.s ?? WHOLE], (v) => v[0].slice(0, 2).map((x) => x / 100), clock, win, 0.001)
    one(lean ? 'inner' : 'outer', 'scale', scale, (v) => `${round3(v[0])} ${round3(v[1])}`, '1 1')
    const open = [`<g${classOf(css.outer, running.outer, hint)}>`]
    if (lean) {
      const at = clock.at(win[0])
      open.push(`<g${matrixText(skewed(get(k.sk, at)[0], get(k.sa ?? NONE, at)[0]))}>`)
      open.push(`<g${classOf(css.inner, running.inner, hint)}>`)
    }
    const anchor = k.a ?? ZERO
    if (isMoving(anchor)) {
      const text = motion(
        'translate',
        track([anchor], (v) => v[0].slice(0, 2).map((x) => -x), clock, win, near),
        point,
        `${hint}-anchor`,
      )
      if (text) open.push(`<g${classOf([], [text], hint)}>`)
    }
    const [x, y] = get(anchor, clock.at(win[0]))
    if (open.length === (lean ? 3 : 1) && (x || y)) open.push(`<g transform="translate(${round1(-x)} ${round1(-y)})">`)
    return open.join('') + inside + '</g>'.repeat(open.length)
  }

  function fade(opacity, clock, win, hint, inside) {
    if (!opacity || !inside) return inside
    const flat = (value) => (value >= 1 ? inside : value <= 0 ? '' : `<g opacity="${round3(value)}">${inside}</g>`)
    if (!isMoving(opacity)) return flat(still(opacity)[0] / 100)
    const keys = track([opacity], (v) => [v[0][0] / 100], clock, win, 0.01)
    const text = motion('opacity', keys, (v) => round3(v[0]), `${hint}-fade`)
    return text ? `<g${classOf([], [text], `${hint}-fade`)}>${inside}</g>` : flat(keys[0].v[0])
  }

  function shown([a, b], win, hint, inside) {
    if (a <= win[0] + 0.02 && b >= win[1] - 0.02) return inside
    const list = []
    if (a > win[0] + 0.02) list.push({ T: win[0], v: [0], ease: 'hold' })
    list.push({ T: a, v: [1], ease: 'hold' })
    if (b < win[1]) list.push({ T: b, v: [0], ease: 'hold' })
    const text = motion('opacity', list, (v) => v[0], `${hint}-shown`)
    return text ? `<g${classOf([], [text], `${hint}-shown`)}>${inside}</g>` : inside
  }

  const calm = (colour) => {
    if (!isMoving(colour)) return colour
    const within = (value) => [].concat(value).map((y) => Math.min(1, Math.max(0, y)))
    const eased = (ease) => ease && { x: ease.x, y: within(ease.y) }
    return { ...colour, keys: undefined, k: colour.k.map((key) => ({ ...key, i: eased(key.i), o: eased(key.o) })) }
  }

  const plain = (props, build, closed, count) => ({
    props,
    build: (v) => [build(v)],
    paths: [{ closed, count }],
    baked: false,
  })

  function trimmed(source, trim) {
    const own = [trim.s, trim.e, trim.o ?? NONE]
    if (!own.some(isMoving)) {
      const [s, e] = own.map(still)
      if (Math.min(s[0], e[0]) <= 0 && Math.max(s[0], e[0]) >= 100) return source
    }
    if (trim.m === 2 && source.paths.length > 1) notes.add('several paths trimmed one after the other')
    const amount = source.props.length
    const wraps = isMoving(own[2]) || still(own[2])[0] !== 0
    return {
      props: [...source.props, ...own],
      baked: true,
      thin: true,
      wraps: wraps || source.wraps,
      paths: source.paths.flatMap(({ count }) => Array(wraps ? 2 : 1).fill({ closed: false, count })),
      build(values) {
        const [[s], [e], [o]] = values.slice(amount)
        const shift = (((o / 360) % 1) + 1) % 1
        let from = Math.min(s, e) / 100 + shift
        let to = Math.max(s, e) / 100 + shift
        if (from >= 1) [from, to] = [from - 1, to - 1]
        return source.build(values.slice(0, amount)).flatMap((v) => {
          const main = cut(v, from, Math.min(1, to))
          return wraps ? [main, cut(v, 0, Math.max(0, to - 1))] : [main]
        })
      },
    }
  }

  function placed(source, k) {
    if (source.merge) return { ...source, sources: source.sources.map((one) => placed(one, k)) }
    const own = propsOf(k)
    if (!own.some(isMoving)) {
      const m = matrixOf(own.map(still))
      return { ...source, build: (values) => source.build(values).map((v) => through(m, v)) }
    }
    const amount = source.props.length
    return {
      ...source,
      baked: true,
      props: [...source.props, ...own],
      build: (values) => source.build(values.slice(0, amount)).map((v) => through(matrixOf(values.slice(amount)), v)),
    }
  }
  const eachPlain = (source, change) =>
    source.merge ? { ...source, sources: source.sources.map((one) => eachPlain(one, change)) } : change(source)

  function sourcesBefore(items, end) {
    let out = []
    for (const it of items.slice(0, end)) {
      if (it.hd) continue
      if (it.ty === 'sh') {
        const first = isMoving(it.ks) ? [].concat(it.ks.k[0].s)[0] : it.ks.k
        if (first.v.length > 1) out.push(plain([it.ks], (v) => v[0], first.c, first.v.length))
      } else if (it.ty === 'el') out.push(plain([it.p, it.s], oval, true, 4))
      else if (it.ty === 'rc') out.push(plain([it.p, it.s, it.r ?? NONE], box, true, 8))
      else if (it.ty === 'sr') {
        const points = Math.round(still(it.pt)[0])
        if (isMoving(it.pt) || still(it.os ?? NONE)[0]) notes.add('a star with round corners')
        out.push(
          plain([it.p, it.r, it.or, it.ir ?? NONE], star(it.sy, points), true, it.sy === 1 ? points * 2 : points),
        )
      } else if (it.ty === 'gr') {
        const k = it.it.find(({ ty }) => ty === 'tr') ?? {}
        const own = sourcesBefore(it.it, it.it.length).map((source) => placed(source, k))
        const isOperand =
          own.length > 1 &&
          !out.length &&
          items.slice(0, end).some(({ ty, mm }, i) => ty === 'mm' && mm > 1 && i > items.indexOf(it))
        out.push(...(isOperand ? [{ merge: 1, sources: own }] : own))
      } else if (it.ty === 'mm') {
        if (out.length > 1) out = [{ merge: it.mm, sources: out }]
      } else if (it.ty === 'tm') out = out.map((source) => eachPlain(source, (one) => trimmed(one, it)))
      else if (it.ty === 'rd' && still(it.r)[0]) notes.add('rounded corners left sharp')
      else if (!['fl', 'st', 'gf', 'gs', 'tr', 'rd', 'no'].includes(it.ty)) notes.add(`the shape ${it.ty}`)
    }
    return out
  }

  function pathOf(sources, style, clock, win, hint) {
    const props = sources.flatMap((source) => source.props)
    const paths = sources.flatMap((source) => source.paths)
    const join = (values) => {
      let at = 0
      return sources.flatMap((source) => {
        const own = values.slice(at, at + source.props.length)
        at += source.props.length
        return source.build(own).flat()
      })
    }
    const keys = track(
      props,
      join,
      clock,
      win,
      tolerance,
      sources.some(({ baked }) => baked),
    )
    const sizes = sources.flatMap((source) =>
      source.build(source.props.map((prop) => get(prop, clock.at(win[0])))).map((v) => v.length),
    )
    const exact = (v) => {
      let at = 0
      return paths.map(({ closed }, i) => {
        const own = v.slice(at, at + sizes[i])
        at += sizes[i]
        return { v: own, closed }
      })
    }
    const commands = commandsOf(
      keys.map(({ v }) => exact(v)),
      HAIR,
    )
    const text = (v) => pathText(exact(v), precision, commands)
    const move = motion('d', keys, (v) => `path("${text(v)}")`, `${hint}-shape`)
    const rounded = style.even ? ' fill-rule="evenodd"' : ''
    return `<path${classOf(style.css, move ? [move, ...style.running] : style.running, hint)}${rounded} d="${text(keys[0].v)}"/>`
  }

  const eachPath = (source) =>
    source.wraps
      ? source.paths.map((path, i) => [{ ...source, paths: [path], build: (values) => [source.build(values)[i]] }])
      : [[source]]
  const flattened = (sources) => sources.flatMap((one) => (one.merge === 1 ? flattened(one.sources) : [one]))

  function emit(given, style, clock, win, hint) {
    const sources = flattened(given)
    const lines = style.css.some((one) => one.startsWith('stroke:'))
    const single = lines ? sources.filter(({ merge, thin }) => !merge && thin) : []
    const flat = sources.filter((one) => !one.merge && !single.includes(one))
    const drawn = [...(flat.length ? [flat] : []), ...single.flatMap(eachPath)]
    let out = drawn
      .map((own) => onlyWhileLong(own, lines, clock, win, hint, pathOf(own, style, clock, win, hint)))
      .join('')
    for (const { merge, sources: own } of sources.filter((one) => one.merge)) {
      if (merge === 2) out += own.map((one) => emit([one], style, clock, win, hint)).join('')
      else if (merge === 5) out += emit(own, { ...style, even: true }, clock, win, hint)
      else {
        const [first, ...others] = own
        const colour = merge === 3 ? '#000000' : '#ffffff'
        const cutBy = { css: [`fill: ${colour}`], running: [], even: false }
        let inside = emit([first], style, clock, win, hint)
        if (merge === 3)
          inside = masked(
            maskOf(others.map((one) => emit([one], cutBy, clock, win, 'cut')).join(''), { inverted: true }),
            inside,
          )
        else for (const one of others) inside = masked(maskOf(emit([one], cutBy, clock, win, 'cut')), inside)
        out += inside
      }
    }
    return out
  }

  function stopsAt(values, count, offset) {
    let i = 0
    while (i < count - 2 && values[(i + 1) * 4] < offset) i++
    const a = values.slice(i * 4, i * 4 + 4)
    const b = values.slice(Math.min(i + 1, count - 1) * 4, Math.min(i + 1, count - 1) * 4 + 4)
    const share = b[0] > a[0] ? Math.min(1, Math.max(0, (offset - a[0]) / (b[0] - a[0]))) : offset > a[0] ? 1 : 0
    const colour = [1, 2, 3].map((k) => a[k] + (b[k] - a[k]) * share)
    const clear = values.slice(count * 4)
    let alpha = 1
    if (clear.length) {
      let k = 0
      while (k + 3 < clear.length && clear[k + 2] < offset) k += 2
      if (offset <= clear[0]) alpha = clear[1]
      else if (k + 3 >= clear.length) alpha = clear.at(-1)
      else
        alpha =
          clear[k + 1] +
          (clear[k + 3] - clear[k + 1]) * Math.min(1, Math.max(0, (offset - clear[k]) / (clear[k + 2] - clear[k] || 1)))
    }
    return [...colour, alpha]
  }

  function light(it, clock, win, hint) {
    const { k: ramp, p: count } = it.g.p ? { k: it.g.k, p: it.g.p } : it.g
    const at = clock.at((win[0] + win[1]) / 2)
    const values = isMoving(ramp) ? ramp.k.map((key) => [].concat(key.s ?? [])).filter((s) => s.length) : [still(ramp)]
    const offsets = [
      ...new Set(
        values.flatMap((one) => [
          ...Array.from({ length: count }, (_, i) => round3(one[i * 4])),
          ...one
            .slice(count * 4)
            .filter((_, i) => i % 2 === 0)
            .map(round3),
        ]),
      ),
    ].sort((a, b) => a - b)
    const stops = offsets.map((offset) => {
      const now = stopsAt(get(ramp, at), count, offset)
      const css = []
      const running = []
      const paint = (v) => forced ?? hexOf(v)
      const keys = isMoving(ramp) ? track([ramp], (v) => stopsAt(v[0], count, offset), clock, win, 0.01) : []
      const colours = keys.length > 1 && !forced ? motion('stop-color', keys, paint, `${hint}-light`) : null
      const clear = keys.length > 1 ? motion('stop-opacity', keys, (v) => round3(v[3]), `${hint}-clear`) : null
      css.push(`stop-color: ${paint(now)}`)
      if (colours) running.push(colours)
      if (clear) running.push(clear)
      if (now[3] < 1) css.push(`stop-opacity: ${round3(now[3])}`)
      return `<stop offset="${offset}"${classOf(css, running, 'shade')}/>`
    })
    const [s, e] = [it.s, it.e].map((prop) => get(prop, at).slice(0, 2))
    const long = Math.hypot(e[0] - s[0], e[1] - s[1])
    const id = label('light')
    let focus = ''
    if (it.t === 2 && it.h && (isMoving(it.h) || still(it.h)[0])) {
      if (isMoving(it.h) || isMoving(it.a)) notes.add('a highlight that moves stands still')
      const angle = Math.atan2(e[1] - s[1], e[0] - s[0]) + (get(it.a ?? NONE, at)[0] * Math.PI) / 180
      const far = (Math.max(-99, Math.min(99, get(it.h, at)[0])) / 100) * long
      focus = ` fx="${round1(s[0] + Math.cos(angle) * far)}" fy="${round1(s[1] + Math.sin(angle) * far)}"`
    }
    const place =
      it.t === 2
        ? `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${round1(s[0])}" cy="${round1(s[1])}" r="${round1(long)}"${focus}>${stops.join('')}</radialGradient>`
        : `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${round1(s[0])}" y1="${round1(s[1])}" x2="${round1(e[0])}" y2="${round1(e[1])}">${stops.join('')}</linearGradient>`
    defs.push(place)
    return { id, s, e, long }
  }

  function movingGround(it, { id, s, e, long }, clock, win, hint) {
    const props = [it.s, it.e]
    const keys = (join, near) => track(props, join, clock, win, near, true)
    const turn = Math.atan2(e[1] - s[1], e[0] - s[0])
    const point = (v) => `${round1(v[0])}px ${round1(v[1])}px`
    const running = [
      motion(
        'translate',
        keys(([a]) => a.slice(0, 2), 0.5),
        point,
        `${hint}-light-move`,
      ),
      motion(
        'scale',
        keys(([a, b]) => [Math.hypot(b[0] - a[0], b[1] - a[1]) / (long || 1)], 0.002),
        (v) => `${round3(v[0])} ${round3(v[0])}`,
        `${hint}-light-size`,
      ),
    ]
    const css = [`translate: ${point(s)}`]
    const angle = keys(
      ([a, b]) => [((((Math.atan2(b[1] - a[1], b[0] - a[0]) - turn) * 180) / Math.PI + 540) % 360) - 180],
      0.2,
    )
    running.push(motion('rotate', angle, (v) => `${round2(v[0])}deg`, `${hint}-light-turn`))
    const area = `x="${-FAR}" y="${-FAR}" width="${FAR * 2}" height="${FAR * 2}"`
    return `<g${classOf(css, running.filter(Boolean), `${hint}-light`)}><g transform="translate(${round1(-s[0])} ${round1(-s[1])})"><rect ${area}${classOf([`fill: url(#${id})`], [], 'ground')}/></g></g>`
  }

  function drawPaint(items, n, m, clock, win, hint, cuts) {
    const colours = refill ?? items[n].c
    const it = colours ? { ...items[n], c: calm(colours) } : items[n]
    const trims = [...items.slice(n).filter(({ ty, hd }) => ty === 'tm' && !hd), ...cuts]
    const sources = sourcesBefore(items, n)
      .map((source) => trims.reduce((now, trim) => eachPlain(now, (one) => trimmed(one, trim)), source))
      .map((source) => placedBy(source, m))
    if (!sources.length) return ''
    const line = it.ty === 'st' || it.ty === 'gs'
    const at = clock.at((win[0] + win[1]) / 2)
    const css = []
    const running = []
    let ground = null
    let colour
    if (it.ty === 'gf' || it.ty === 'gs') {
      const clear = [].concat(isMoving(it.g.k) ? 1 : still(it.g.k).slice(it.g.p * 4)).length
      if (forced && !clear) colour = forced
      else {
        const turnedLight = m === ID ? it : { ...it, s: seen(it.s, m), e: seen(it.e, m) }
        const lamp = light(turnedLight, clock, win, hint)
        colour = `url(#${lamp.id})`
        if (isMoving(it.s) || isMoving(it.e)) ground = movingGround(turnedLight, lamp, clock, win, hint)
      }
    } else if (forced) colour = forced
    else {
      colour = hexOf(get(it.c, at))
      if (isMoving(it.c)) {
        const text = motion(
          line ? 'stroke' : 'fill',
          track([it.c], (v) => v[0].slice(0, 3), clock, win, 0.01),
          hexOf,
          `${hint}-colour`,
        )
        if (text) running.push(text)
      }
    }
    const styleFor = (paint) => {
      const out = [`fill: ${line ? 'none' : paint}`]
      const moving = []
      if (line) {
        const size = Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2]))
        const width = (v) => round1(v[0] * size)
        out.push(`stroke: ${paint}`, `stroke-width: ${width(get(it.w, at))}`)
        if (isMoving(it.w)) {
          const text = motion(
            'stroke-width',
            track([it.w], (v) => v[0].slice(0, 1), clock, win, 0.3),
            width,
            `${hint}-width`,
          )
          if (text) moving.push(text)
        }
        if (it.lc > 1) out.push(`stroke-linecap: ${it.lc === 2 ? 'round' : 'square'}`)
        if (it.lj > 1) out.push(`stroke-linejoin: ${it.lj === 2 ? 'round' : 'bevel'}`)
        if (it.d) {
          const lengths = it.d.filter((one) => one.n !== 'o')
          const starts = it.d.find((one) => one.n === 'o')
          const dash = (property, list) => {
            const write = (v) => v.map(round1).join(' ')
            const sizes = (v) => v.map(([one]) => one * size)
            out.push(`${property}: ${write(sizes(list.map((one) => get(one.v, at))))}`)
            if (!list.some((one) => isMoving(one.v))) return
            const text = motion(
              property,
              track(
                list.map((one) => one.v),
                sizes,
                clock,
                win,
                0.3,
              ),
              write,
              `${hint}-dash`,
            )
            if (text) moving.push(text)
          }
          dash('stroke-dasharray', lengths)
          if (starts) dash('stroke-dashoffset', [starts])
        }
      }
      return { css: out, running: moving, even: it.r === 2 && !line }
    }
    let inside
    if (ground) inside = masked(maskOf(emit(sources, styleFor('#ffffff'), clock, win, hint)), ground)
    else {
      const style = styleFor(colour)
      style.running.push(...running)
      inside = emit(sources, { ...style, css: [...css, ...style.css] }, clock, win, hint)
    }
    if (it.bm) inside = `<g style="mix-blend-mode: ${BLENDS[it.bm]}">${inside}</g>`
    return fade(it.o, clock, win, hint, inside)
  }

  function onlyWhileLong(sources, line, clock, win, hint, inside) {
    const list = sources.flatMap(function flat(one) {
      return one.merge ? one.sources.flatMap(flat) : [one]
    })
    if (!line || !list.some(({ thin }) => thin)) return inside
    const keys = []
    for (let T = Math.ceil(win[0]); T < win[1]; T++) {
      const long = list.some((one) => {
        const paths = one.build(one.props.map((prop) => get(prop, clock.at(T))))
        return paths.some((v) => v.some((value, i) => i > 1 && Math.abs(value - v[i % 2]) > 0.5))
      })
      if (keys.at(-1)?.v[0] !== +long) keys.push({ T: keys.length ? T : win[0], v: [+long], ease: 'hold' })
    }
    if (keys.length === 1) return keys[0].v[0] ? inside : ''
    const text = motion('opacity', keys, (v) => v[0], `${hint}-drawn`)
    return `<g${classOf([], [text], `${hint}-drawn`)}>${inside}</g>`
  }

  const placedBy = (source, m) =>
    m === ID
      ? source
      : source.merge
        ? { ...source, sources: source.sources.map((one) => placedBy(one, m)) }
        : { ...source, build: (values) => source.build(values).map((v) => through(m, v)) }
  const seen = (prop, m) =>
    isMoving(prop)
      ? {
          a: 1,
          k: prop.k.map((key) => ({
            ...key,
            ...(key.s && { s: through(m, key.s.slice(0, 2)) }),
            ...(key.e && { e: through(m, key.e.slice(0, 2)) }),
            to: undefined,
            ti: undefined,
          })),
        }
      : { a: 0, k: through(m, still(prop).slice(0, 2)) }

  function drawItems(items, m, clock, win, hint, cuts = []) {
    let out = ''
    for (let n = items.length - 1; n >= 0; n--) {
      const it = items[n]
      if (it.hd) continue
      if (['fl', 'st', 'gf', 'gs'].includes(it.ty)) out += drawPaint(items, n, m, clock, win, hint, cuts)
      if (it.ty !== 'gr') continue
      const k = it.it.find(({ ty }) => ty === 'tr') ?? {}
      const moves = movesIn(k)
      let inside = drawItems(it.it, moves ? ID : times(m, standing(k)), clock, win, hint, [
        ...items.slice(n).filter(({ ty, hd }) => ty === 'tm' && !hd),
        ...cuts,
      ])
      if (moves && inside) {
        const text = matrixText(m)
        inside = wrap(k, clock, win, hint, inside)
        if (text) inside = `<g${text}>${inside}</g>`
      }
      out += fade(k.o, clock, win, hint, inside)
    }
    return out
  }

  function windowOf(layer, clock, win) {
    if (clock.line) {
      const picture = (time) => Math.ceil((time - clock.line[1]) / clock.line[0] - 0.01)
      return [Math.max(win[0], picture(layer.ip)), Math.min(win[1], picture(layer.op))]
    }
    let first = null
    let last = null
    for (let T = win[0]; T < win[1]; T++) {
      const now = clock.at(T)
      if (now < layer.ip - 1e-6 || now >= layer.op) continue
      first ??= T
      last = T + 1
    }
    return first === null ? [0, 0] : [first, Math.min(last, win[1])]
  }

  function clockOf(layer, clock) {
    const speed = layer.sr ?? 1
    if (layer.tm) return { at: (T) => get(layer.tm, clock.at(T))[0] * film.fr }
    if (!clock.line) return { at: (T) => (clock.at(T) - layer.st) / speed }
    const line = [clock.line[0] / speed, (clock.line[1] - layer.st) / speed]
    return { line, at: (T) => line[0] * T + line[1] }
  }

  function byMasks(layer, clock, win, inside) {
    const masks = (layer.masksProperties ?? []).filter(({ mode }) => mode !== 'n')
    let content = ''
    let ground = false
    const close = () => {
      if (content || ground) inside = masked(maskOf(content, { inverted: ground, light: true }), inside)
      content = ''
      ground = false
    }
    masks.forEach((mask, i) => {
      if (mask.mode === 'i') close()
      if ((!i || !content) && mask.mode === 's') ground = true
      const alone = mask.mode === 'f' && masks.length === 1
      if (!'asi'.includes(mask.mode) && !alone) notes.add(`the mask ${mask.mode}`)
      const colour = mask.mode === 's' ? '#000000' : '#ffffff'
      const first = isMoving(mask.pt) ? [].concat(mask.pt.k[0].s)[0] : mask.pt.k
      const source = plain([mask.pt], (v) => v[0], true, first.v.length)
      const wide = still(mask.x ?? NONE)[0]
      const css = [`fill: ${colour}`]
      if (wide > 0) css.push(`stroke: ${colour}`, `stroke-width: ${round1(wide * 2)}`)
      if (wide < 0) css.push('stroke: #000000', `stroke-width: ${round1(-wide * 2)}`)
      if (isMoving(mask.x)) notes.add('a mask whose edge moves')
      const drawn = fade(
        mask.o,
        clock,
        win,
        'mask',
        emit([source], { css, running: [], even: false }, clock, win, 'mask'),
      )
      if (mask.inv) {
        const other = emit([source], { css: ['fill: #000000'], running: [], even: false }, clock, win, 'mask')
        content += masked(
          maskOf(other, { inverted: true }),
          `<rect x="${-FAR}" y="${-FAR}" width="${FAR * 3}" height="${FAR * 3}" fill="${colour}"/>`,
        )
      } else content += drawn
      if (mask.mode === 'i') close()
    })
    close()
    return inside
  }

  function drawLayer(layer, all, clock, before) {
    const win = windowOf(layer, clock, before)
    if (win[1] <= win[0]) return ''
    const hint = slug(layer.nm)
    let inside = ''
    const effects = (layer.ef ?? []).filter(({ en }) => en !== 0)
    const paint = effects.find(({ ty }) => ty === 21)
    const cutter = effects.find(({ ty }) => ty === 28)
    const refilled = refill
    if (paint) refill = paint.ef.find(({ ty }) => ty === 2).v
    if (layer.ty === 4) inside = drawItems(layer.shapes, ID, clock, win, hint)
    else if (layer.ty === 0) inside = drawComp(comps[layer.refId], clockOf(layer, clock), win)
    else if (layer.ty === 1)
      inside = `<path${classOf([`fill: ${forced ?? layer.sc.toLowerCase()}`], [], hint)} d="M0 0H${layer.sw}V${layer.sh}H0Z"/>`
    else if (layer.ty !== 3) notes.add(`the layer kind ${layer.ty}`)
    refill = refilled
    if (!inside) return ''
    if (layer.ao) notes.add('turns along its way')
    if (layer.ddd) notes.add('a layer in space')
    for (const { ty, nm } of effects) if (ty !== 21 && ty !== 28) notes.add(`the effect ${nm}`)
    if (layer.hasMask) inside = byMasks(layer, clock, win, inside)
    inside = fade(layer.ks.o, clock, win, hint, inside)
    for (let one = layer; one; one = all.find(({ ind }) => one.parent !== undefined && ind === one.parent))
      inside = wrap(one.ks, clock, win, slug(one.nm), inside)
    const cutBy = cutter && all.find(({ ind }) => ind === cutter.ef[0].v.k)
    if (cutBy && cutBy !== layer) {
      if (cutter.ef[1].v.k !== 4) notes.add('a window by an effect, not by its shape')
      inside = masked(
        maskOf(
          painted('#ffffff', () => drawLayer(cutBy, all, clock, win)),
          { inverted: false },
        ),
        inside,
      )
    }
    if (layer.tt) {
      const by = layer.tp !== undefined ? all.find(({ ind }) => ind === layer.tp) : all[all.indexOf(layer) - 1]
      const [inverted, light] = [layer.tt === 2, layer.tt > 2]
      if (layer.tt === 4) notes.add('a window by darkness')
      const content = painted(light ? null : inverted ? '#000000' : '#ffffff', () => drawLayer(by, all, clock, win))
      inside = masked(maskOf(content, { inverted, light }), inside)
    }
    inside = shown(win, before, hint, inside)
    return layer.bm ? `<g style="mix-blend-mode: ${BLENDS[layer.bm]}">${inside}</g>` : inside
  }

  function drawComp(layers, clock, win) {
    let out = ''
    for (let n = layers.length - 1; n >= 0; n--) {
      const layer = layers[n]
      const isWindow = layer.td || layers.some(({ tt, tp }) => tt && tp !== undefined && tp === layer.ind)
      if (!isWindow && !layer.hd && layer.ty !== 3) out += drawLayer(layer, layers, clock, win)
    }
    return out
  }

  const drawing = drawComp(film.layers, { line: [1, 0], at: (T) => T }, [FROM, TO])
  const css = [
    `.${name} { --loop: ${round3((TO - FROM) / film.fr)}s; --time: calc(var(--loop) * var(--emoji-tempo)) }`,
    ...[...rules].map(([body, given]) => `.${given} { ${body} }`),
    ...[...movements].map(([body, given]) => `@keyframes ${given} {\n${body}\n}`),
  ]
  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${film.w} ${film.h}" class="emoji ${name}">`,
    `<style>\n${css.join('\n')}\n</style>`,
    ...(defs.length ? [`<defs>${defs.join('')}</defs>`] : []),
    `${drawing}\n</svg>\n`,
  ].join('\n')
  if (/NaN|undefined|Infinity/.test(svg)) notes.add('holds a broken number')
  return { svg, notes: [...notes], seconds: round3((TO - FROM) / film.fr) }
}
