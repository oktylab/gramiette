import { writeFileSync } from 'node:fs'
import { drawing } from './drawing.mjs'
import { bend, commandsOf, cubic, oval, pathText, round2, round3 } from './outline.mjs'
import { PICTURES } from './moves.mjs'

export { drawing } from './drawing.mjs'
export { arc, follow, pictures, press, spring } from './moves.mjs'
export { bend, cubic, pathText, teeth } from './outline.mjs'

const HEAVIEST = 45_000
const FAR = 512
const WHOLE = `x="${-FAR}" y="${-FAR}" width="${FAR * 2 + 128}" height="${FAR * 2 + 128}"`
const NAMES = { translate: 'move', rotate: 'turn', scale: 'size', opacity: 'fade', d: 'shape' }

export const curves = {
  rise: 'cubic-bezier(.17,.67,.45,1)',
  fall: 'cubic-bezier(.55,0,.83,.43)',
  glide: 'cubic-bezier(.4,0,.5,1)',
  snap: 'cubic-bezier(.2,0,0,1)',
  kick: 'cubic-bezier(.3,1.6,.6,1)',
  even: 'linear',
  hold: 'steps(1, end)',
}

function mostCommon(list) {
  const times = new Map()
  for (const one of list) times.set(one, (times.get(one) ?? 0) + 1)
  return [...times].sort((a, b) => b[1] - a[1])[0]?.[0]
}

export function icon(name, { seconds, from = name, story, detail = 10 }) {
  const { parts, lights } = drawing(from)
  const rules = new Map()
  const movements = new Map()
  const defs = []
  const given = {}
  const painted = new Set()

  const label = (hint) => {
    const wanted = `${name}-${hint}`
    given[wanted] = (given[wanted] ?? 0) + 1
    return given[wanted] > 1 ? `${wanted}-${given[wanted]}` : wanted
  }

  const rule = (body, hint) => {
    if (!rules.has(body)) rules.set(body, label(hint))
    return rules.get(body)
  }

  const movement = (property, keys, write, hint) => {
    const list = keys.filter((key, i) => !i || key[0] !== keys[i - 1][0] || i === keys.length - 1)
    const where = `${name}, ${hint}, ${NAMES[property]}`
    keys.forEach((key, i) => {
      if (i && key[0] === keys[i - 1][0] && write(key) !== write(keys[i - 1]))
        console.log(`${where}: two places at ${key[0]}, only one of them counts`)
    })
    if (list.length < 2) throw new Error(`${where}: a movement needs two moments`)
    list.forEach(([at], i) => {
      if (at < 0 || at > 100 || (i && at <= list[i - 1][0])) throw new Error(`${where}: moment ${at} is out of order`)
    })
    const [first, last] = [list[0], list.at(-1)]
    const fullTurns = property === 'rotate' && Math.abs((last[1] - first[1]) % 360) < 0.01
    if (write(first) !== write(last) && !fullTurns) {
      throw new Error(
        `${where}: the loop would jump, it starts at ${write(first)} and ends at ${write(last)}. ` +
          `If it is not seen at 0, begin with the end pose and 'hold', and give the start pose at the moment it comes into sight.`,
      )
    }
    const says = new Map()
    const say = (text, key, i) => {
      const moments = [round2(key[0])]
      if (i === 0 && key[0] > 0) moments.unshift(0)
      if (i === list.length - 1 && key[0] < 100) moments.push(100)
      says.set(text, [...(says.get(text) ?? []), ...moments])
    }
    const values = list.map(write)
    const stays = (i) => i === list.length - 1 || values[i + 1] === values[i]
    const curveOf = (key) => curves[key.find((word, k) => k && typeof word === 'string' && curves[word]) ?? 'glide']
    const usual = mostCommon(list.filter((_, i) => !stays(i)).map(curveOf)) ?? curves.even
    list.forEach((key, i) => {
      if (stays(i)) return
      const curve = curveOf(key)
      const timing = curve === usual ? '' : `;animation-timing-function:${curve}`
      say(`${property}:${values[i]}${timing}`, key, i)
    })
    list.forEach((key, i) => {
      if (!stays(i)) return
      const plain = `${property}:${values[i]}`
      say([...says.keys()].find((text) => text.split(';animation')[0] === plain) ?? plain, key, i)
    })
    const body = [...says].map(([text, moments]) => `${moments.map((at) => `${at}%`).join(',')}{${text}}`).join('\n')
    if (!movements.has(body)) movements.set(body, label(`${hint}-${NAMES[property]}`))
    return `${movements.get(body)} var(--time) ${usual}`
  }

  const classOf = (css, running, hint) => {
    const all = running.length ? [...css, `animation: ${running.join(', ')}`] : css
    return all.length ? ` class="${rule(all.join('; '), hint)}"` : ''
  }

  const paint = ({ fill }) => {
    const id = /url\(#([^)]+)\)/.exec(fill)?.[1]
    if (!id) return fill
    const { tag, attrs, stops } = lights[id]
    const own = `${name}-light-${Object.keys(lights).indexOf(id) + 1}`
    if (!painted.has(id)) {
      painted.add(id)
      const text = Object.entries({ ...attrs, id: own })
        .map(([key, value]) => ` ${key}="${value}"`)
        .join('')
      const inside = stops.map(({ at, colour, opacity }) => {
        const css = `stop-color: ${colour}${opacity < 1 ? `; stop-opacity: ${round3(opacity)}` : ''}`
        return `<stop offset="${round3(at)}" class="${rule(css, 'shade')}"/>`
      })
      defs.push(`<${tag}${text}>${inside.join('')}</${tag}>`)
    }
    return `url(#${own})`
  }

  const seenKeys = (hint, keys) => movement('opacity', keys, ([, value]) => round3(value), hint)

  function outline(path, { fill, opacity = 1, hint = 'shape', shape, fade, stroke, width } = {}) {
    const parts = typeof path === 'string' ? cubic(path) : path
    const css = [`fill: ${fill ?? 'none'}`]
    if (stroke)
      css.push(`stroke: ${stroke}`, `stroke-width: ${width}`, 'stroke-linecap: round', 'stroke-linejoin: round')
    if (opacity < 1 && !fade) css.push(`opacity: ${round3(opacity)}`)
    if (fade && fade[0][1] < 1) css.push(`opacity: ${round3(fade[0][1])}`)
    const running = []
    const poses = new Map((shape ?? []).map((key) => [key, key[1] ? bend(parts, key[1]) : parts]))
    const commands = commandsOf([parts, ...poses.values()])
    if (shape)
      running.push(movement('d', shape, (key) => `path("${pathText(poses.get(key), detail, commands)}")`, hint))
    if (fade) running.push(seenKeys(hint, fade))
    return `<path${classOf(css, running, hint)} d="${pathText(parts, shape ? detail : detail * 10, commands)}"/>`
  }

  function part(which, more = {}) {
    if (Array.isArray(which)) return which.map((i) => part(i, more)).join('')
    const one = parts[which]
    return outline(one.d, { opacity: one.opacity, hint: `part-${which + 1}`, ...more, fill: more.fill ?? paint(one) })
  }

  function range(first, last, more) {
    return part(
      Array.from({ length: last - first + 1 }, (_, i) => first + i),
      more,
    )
  }

  function group(hint, { pivot = [64, 118], move, turn, size, fade, place } = {}, ...kids) {
    const css = turn || size ? [`transform-origin: ${round2(pivot[0])}px ${round2(pivot[1])}px`] : []
    if (fade && fade[0][1] < 1) css.push(`opacity: ${round3(fade[0][1])}`)
    const running = []
    if (move) running.push(movement('translate', move, ([, x, y]) => `${round2(x)}px ${round2(y)}px`, hint))
    if (turn) running.push(movement('rotate', turn, ([, angle]) => `${round2(angle)}deg`, hint))
    if (size) running.push(movement('scale', size, ([, x, y]) => `${round3(x)} ${round3(y)}`, hint))
    if (fade) running.push(seenKeys(hint, fade))
    const drawn = `<g${classOf(css, running, hint)}>${kids.flat().join('')}</g>`
    if (!place) return drawn
    const [x, y, angle = 0, scale = 1] = place
    return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">${drawn}</g>`
  }

  function window(hint, shape, kids, { outside = false } = {}) {
    const id = label(`${hint}-window`)
    const inBlack = (text, old) => {
      const body = [...rules].find(([, given]) => given === old)?.[0]
      if (!body?.includes('fill: ')) return text
      return `class="${rule(body.replace(/fill: [^;]+/, 'fill: #000000'), `${hint}-cut`)}"`
    }
    const cut = outside ? shape.replace(/class="([^"]+)"/g, inBlack) : shape
    const ground = outside ? `<rect ${WHOLE} fill="#ffffff"/>` : ''
    const type = outside ? 'luminance' : 'alpha'
    defs.push(`<mask id="${id}" maskUnits="userSpaceOnUse" ${WHOLE} style="mask-type: ${type}">${ground}${cut}</mask>`)
    return `<g mask="url(#${id})">${[kids].flat().join('')}</g>`
  }

  function only(hint, from, till, ...kids) {
    if (from <= 0 && till >= 100) return kids.flat().join('')
    const keys = [[from, 1, 'hold']]
    if (from > 0) keys.unshift([0, 0, 'hold'])
    if (till < 100) keys.push([till, 0, 'hold'])
    return group(hint, { fade: [...keys, [100, from > 0 ? 0 : 1]] }, ...kids)
  }

  function eaten(hint, { whole, flesh, shade, inside = '', bites, back }, ...kids) {
    const quick = 200 / PICTURES / seconds
    const mouth = ({ at, from: [x, y] }, edge, colour, stop = [0, 0]) =>
      group(
        `${hint}-mouth`,
        {
          move: [
            [0, x, y],
            [at, x, y, 'even'],
            [at + quick, ...stop, 'hold'],
            [back, x, y],
            [100, x, y],
          ],
        },
        outline(edge, { fill: colour, hint: `${hint}-bite` }),
      )
    const mouths = (edge) => bites.map((bite) => mouth(bite, bite[edge], '#000000')).join('')
    const shades = bites.map((bite) => {
      const far = Math.hypot(...bite.from)
      return mouth(
        bite,
        bite.out,
        shade,
        bite.from.map((value) => (-value / far) * 2.4),
      )
    })
    const body = outline(whole, { fill: '#ffffff', hint: 'seen' })
    return window(
      `${hint}-eaten`,
      mouths('out'),
      [
        outline(whole, { fill: flesh, hint: `${hint}-flesh` }),
        shade ? window(`${hint}-in`, body, shades) : '',
        inside,
        window(`${hint}-skin`, mouths('skin'), kids, { outside: true }),
      ],
      { outside: true },
    )
  }

  function save(...kids) {
    if (!story) throw new Error(`${name} has no story`)
    const css = [
      `.${name} { --loop: ${round3(seconds)}s; --time: calc(var(--loop) * var(--emoji-tempo)) }`,
      ...[...rules].map(([body, given]) => `.${given} { ${body} }`),
      ...[...movements].map(([body, given]) => `@keyframes ${given} {\n${body}\n}`),
    ]
    const svg = [
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" class="emoji ${name}" data-story="${story}">`,
      `<style>\n${css.join('\n')}\n</style>`,
      ...(defs.length ? [`<defs>${defs.join('')}</defs>`] : []),
      `${kids.flat().join('')}\n</svg>\n`,
    ].join('\n')
    if (/NaN|undefined/.test(svg)) throw new Error(`${name} holds a broken number`)
    writeFileSync(`raw/${name}.svg`, svg)
    const note = svg.length > HEAVIEST ? `, TOO HEAVY: at most ${HEAVIEST}` : ''
    console.log(`${name}: ${round3(seconds)} s, ${movements.size} movements, ${svg.length} bytes${note}`)
  }

  return { parts, part, range, outline, group, window, only, eaten, save, oval }
}
