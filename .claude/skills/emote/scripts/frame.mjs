import { mixed, resolved } from './colour.mjs'

const NUMBER = /-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g
const COLOURS = ['fill', 'stroke', 'stop-color']
const PAINTED = [...COLOURS, 'd', 'stroke-width', 'stop-opacity', 'stroke-dasharray', 'stroke-dashoffset']
const COPIED = [
  'stroke-width',
  'stroke-linecap',
  'stroke-linejoin',
  'stroke-dasharray',
  'stroke-dashoffset',
  'stop-opacity',
  'fill-opacity',
  'clip-path',
  'mask',
]

export function declarations(body) {
  const out = {}
  let depth = 0
  let current = ''
  const put = () => {
    const colon = current.indexOf(':')
    if (colon > 0) out[current.slice(0, colon).trim()] = current.slice(colon + 1).trim()
    current = ''
  }
  for (const letter of body) {
    if (letter === '(') depth++
    if (letter === ')') depth--
    if (letter === ';' && !depth) put()
    else current += letter
  }
  put()
  return out
}

function words(text, by) {
  const out = []
  let depth = 0
  let current = ''
  const put = () => {
    if (current.trim()) out.push(current.trim())
    current = ''
  }
  for (const letter of text) {
    if (letter === '(') depth++
    if (letter === ')') depth--
    const ends = by === ' ' ? /\s/.test(letter) : letter === by
    if (!depth && ends) put()
    else current += letter
  }
  put()
  return out
}

export function readCss(source) {
  const text = source.replace(/\/\*[\s\S]*?\*\//g, '')
  const rules = []
  const movements = {}
  let index = 0
  while (index < text.length) {
    const open = text.indexOf('{', index)
    if (open < 0) break
    const head = text.slice(index, open).trim()
    let depth = 1
    index = open + 1
    while (depth && index < text.length) {
      if (text[index] === '{') depth++
      if (text[index] === '}') depth--
      index++
    }
    const body = text.slice(open + 1, index - 1)
    if (head.startsWith('@keyframes')) {
      const keys = [...body.matchAll(/([^{}]+)\{([^{}]*)\}/g)].flatMap(([, moments, css]) =>
        moments.split(',').map((moment) => ({ at: parseFloat(moment) / 100, css: declarations(css) })),
      )
      movements[head.slice(10).trim()] = keys.sort((a, b) => a.at - b.at)
    } else if (!head.startsWith('@')) {
      for (const selector of head.split(',')) rules.push({ selector: selector.trim(), css: declarations(body) })
    }
  }
  return { rules, movements }
}

export function readSvg(source) {
  const root = { tag: '#', attrs: {}, kids: [], css: '' }
  const open = [root]
  const text = source.replace(/<\?xml[^>]*>|<!DOCTYPE[^>]*>|<!--[\s\S]*?-->/g, '')
  const TAG = /<style>([\s\S]*?)<\/style>|<(\/?)([\w:-]+)((?:\s+[\w:-]+="[^"]*")*)\s*(\/?)>/g
  for (const [, style, closing, tag, attributes, alone] of text.matchAll(TAG)) {
    if (style !== undefined) root.css += style
    else if (closing) open.pop()
    else {
      const attrs = Object.fromEntries([...attributes.matchAll(/([\w:-]+)="([^"]*)"/g)].map((a) => [a[1], a[2]]))
      const node = { tag, attrs, kids: [] }
      open.at(-1).kids.push(node)
      if (!alone) open.push(node)
    }
  }
  if (open.length !== 1) throw new Error(`the tag ${open.at(-1).tag} is not closed`)
  return root
}

function withValues(text, values) {
  let out = text
  for (let i = 0; i < 40 && out.includes('var('); i++) {
    out = out.replace(/var\((--[\w-]+)(?:,\s*([^()]*))?\)/g, (_, name, otherwise) => {
      const value = values[name] ?? otherwise
      if (value === undefined) throw new Error(`the theme has no ${name}`)
      return value
    })
  }
  return out
}

function amount(text) {
  const sum = String(text)
    .replace(/calc/g, '')
    .replace(/(\d)(px|deg|s|%)/g, '$1')
  if (!/^[-+*/().\d\s]*$/.test(sum)) throw new Error(`not a number: ${text}`)
  return Function(`return ${sum}`)()
}

function easing(text) {
  if (!text || text === 'linear') return (x) => x
  if (text.startsWith('steps(1')) return (x) => (x >= 1 ? 1 : 0)
  const points = /cubic-bezier\(([^)]*)\)/.exec(text)
  if (!points) throw new Error(`unknown curve ${text}`)
  const [ax, ay, bx, by] = points[1].split(',').map(Number)
  const on = (a, b, t) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3
  return (x) => {
    let low = 0
    let high = 1
    for (let i = 0; i < 30; i++) {
      const middle = (low + high) / 2
      if (on(ax, bx, middle) < x) low = middle
      else high = middle
    }
    return on(ay, by, (low + high) / 2)
  }
}

function between(from, to, share) {
  const start = from.match(NUMBER) ?? []
  const end = to.match(NUMBER) ?? []
  const shape = (text) => text.replace(NUMBER, '#').replace(/[\s,]+/g, '')
  if (start.length !== end.length || shape(from) !== shape(to))
    throw new Error(`two outlines do not match:\n${from}\n${to}`)
  let i = -1
  return from.replace(NUMBER, () => {
    i++
    return ' ' + String(Math.round((+start[i] + (end[i] - start[i]) * share) * 1000) / 1000)
  })
}

export function usualCurve(animation, name) {
  const one = words(animation, ',').find((part) => words(part, ' ').includes(name))
  return words(one, ' ').find((word) => /^(cubic-bezier|steps)\(/.test(word)) ?? 'linear'
}

const outlineOf = (value) => value.replace(/^path\(["'](.*)["']\)$/s, '$1')

function numbersOf(value, property) {
  const list = words(value, ' ').map(amount)
  if (property === 'scale') return [list[0], list[1] ?? list[0]]
  if (property === 'translate') return [list[0], list[1] ?? 0]
  return list
}

function moved(css, now, values) {
  if (!now.translate && !now.rotate && !now.scale) return ''
  const [originX, originY] = css['transform-origin']
    ? words(withValues(css['transform-origin'], values), ' ').map(amount)
    : [0, 0]
  const [x, y] = now.translate ?? [0, 0]
  const [angle] = now.rotate ?? [0]
  const [wide, high] = now.scale ?? [1, 1]
  const f = (value) => value.toFixed(4)
  return `translate(${f(x + originX)} ${f(y + originY)}) rotate(${f(angle)}) scale(${f(wide)} ${f(high)}) translate(${f(-originX)} ${f(-originY)})`
}

function played(keys, name, usual, loopShare, values, now) {
  const properties = new Set(keys.flatMap(({ css }) => Object.keys(css)))
  properties.delete('animation-timing-function')
  for (const property of properties) {
    const own = keys.filter(({ css }) => property in css)
    if (own[0].at > 0 || own.at(-1).at < 1) throw new Error(`${name} has no first or no last moment`)
    const last = own.findIndex(({ at }, i) => i && loopShare <= at)
    const [a, b] = [own[last - 1], own[last]]
    const curve = easing(withValues(a.css['animation-timing-function'] ?? usual, values))
    const share = b.at === a.at ? 1 : curve((loopShare - a.at) / (b.at - a.at))
    const [from, to] = [a, b].map(({ css }) => withValues(css[property], values))
    if (property === 'd') now.d = between(outlineOf(from), outlineOf(to), share)
    else if (property === 'visibility') now.visibility = share >= 1 ? to : from
    else if (COLOURS.includes(property)) now[property] = mixed(resolved(from), resolved(to), share)
    else {
      const end = numbersOf(to, property)
      now[property] = numbersOf(from, property).map((value, i) => value + (end[i] - value) * share)
    }
  }
}

const isCovered = (node, covered) =>
  (node.attrs.class ?? '')
    .split(' ')
    .some((name) => covered.some((hint) => new RegExp(`^[a-z][a-z-]*-${hint}(-\\d+)?$`).test(name)))

export function frame(svgText, themeText, share, prefix = '', covered = []) {
  const root = readSvg(svgText)
  const theme = readCss(themeText)
  const own = readCss(root.css)
  const rules = new Map()
  for (const { selector, css } of [...theme.rules, ...own.rules]) {
    if (!/^\.[\w-]+$/.test(selector)) continue
    rules.set(selector.slice(1), { ...rules.get(selector.slice(1)), ...css })
  }

  const draw = (node, above, cut = false) => {
    const inMask = cut || node.tag === 'mask'
    if (covered.length && !inMask && isCovered(node, covered)) return ''
    const css = Object.assign({}, ...(node.attrs.class ?? '').split(' ').map((name) => rules.get(name) ?? {}))
    const values = { ...above }
    for (const name in css) if (name.startsWith('--')) values[name] = css[name]
    const attrs = { ...node.attrs }
    delete attrs.class
    if (node.tag !== 'mask' && !attrs.style?.includes('mix-blend')) delete attrs.style

    const now = {}
    for (const property of ['translate', 'rotate', 'scale', 'opacity']) {
      if (css[property]) now[property] = numbersOf(withValues(css[property], values), property)
    }
    for (const one of css.animation ? words(css.animation, ',') : []) {
      const name = words(one, ' ').find((word) => own.movements[word])
      if (!name) throw new Error(`no movement for ${one}`)
      played(own.movements[name], name, usualCurve(css.animation, name), Math.min(share, 0.99999), values, now)
    }
    if (now.visibility === 'hidden' || (now.opacity && now.opacity[0] === 0)) return ''

    for (const property of COLOURS) if (css[property]) attrs[property] = resolved(withValues(css[property], values))
    for (const property of COPIED) if (css[property]) attrs[property] = withValues(css[property], values)
    for (const property of PAINTED) if (now[property] !== undefined) attrs[property] = now[property]
    if (now.opacity) attrs.opacity = now.opacity[0]
    const transform = [moved(css, now, values), attrs.transform].filter(Boolean).join(' ')
    if (transform) attrs.transform = transform
    if (attrs.id) attrs.id = prefix + attrs.id
    for (const name in attrs) attrs[name] = String(attrs[name]).replace(/url\(#/g, `url(#${prefix}`)
    if (attrs.href) attrs.href = `#${prefix}${attrs.href.slice(1)}`

    const text = Object.entries(attrs)
      .map(([name, value]) => ` ${name}="${value}"`)
      .join('')
    return `<${node.tag}${text}>${node.kids.map((kid) => draw(kid, values, inMask)).join('')}</${node.tag}>`
  }
  return root.kids.map((kid) => draw(kid, {})).join('')
}
