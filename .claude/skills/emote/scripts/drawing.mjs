import { existsSync, readFileSync } from 'node:fs'
import { declarations, readSvg } from './frame.mjs'
import { bend, box, cubic, oval } from './outline.mjs'

const STILL = [1, 0, 0, 1, 0, 0]

const times = (a, b) => [
  a[0] * b[0] + a[2] * b[1],
  a[1] * b[0] + a[3] * b[1],
  a[0] * b[2] + a[2] * b[3],
  a[1] * b[2] + a[3] * b[3],
  a[0] * b[4] + a[2] * b[5] + a[4],
  a[1] * b[4] + a[3] * b[5] + a[5],
]

function matrixOf(transform = '') {
  let matrix = STILL
  for (const [, kind, list] of transform.matchAll(/(\w+)\(([^)]*)\)/g)) {
    const [a, b, c, d, e, f] = list
      .trim()
      .split(/[\s,]+/)
      .map(Number)
    if (kind === 'matrix') matrix = times(matrix, [a, b, c, d, e, f])
    if (kind === 'translate') matrix = times(matrix, [1, 0, 0, 1, a, b ?? 0])
    if (kind === 'scale') matrix = times(matrix, [a, 0, 0, b ?? a, 0, 0])
    if (kind === 'rotate') {
      const angle = (a * Math.PI) / 180
      const turn = [Math.cos(angle), Math.sin(angle), -Math.sin(angle), Math.cos(angle), 0, 0]
      const around = times(times([1, 0, 0, 1, b ?? 0, c ?? 0], turn), [1, 0, 0, 1, -(b ?? 0), -(c ?? 0)])
      matrix = times(matrix, around)
    }
  }
  return matrix
}

function pathOf({ tag, attrs }) {
  if (attrs.d) return attrs.d
  if (tag === 'circle' || tag === 'ellipse') {
    return oval(+(attrs.cx ?? 0), +(attrs.cy ?? 0), +(attrs.rx ?? attrs.r), +(attrs.ry ?? attrs.r))
  }
  if (tag === 'polygon') return `M${attrs.points.trim()}Z`
  if (tag === 'rect') return `M${attrs.x} ${attrs.y}h${attrs.width}v${attrs.height}h${-attrs.width}Z`
}

export function drawing(name) {
  const file = [`drawings/${name}.svg`, `noto-static/${name}.svg`].find(existsSync)
  if (!file) throw new Error(`there is no drawing of ${name}`)
  const parts = []
  const lights = {}

  const lightOf = ({ tag, attrs, kids }) => {
    const stops = kids.map((stop) => {
      const own = { ...declarations(stop.attrs.style ?? ''), ...stop.attrs }
      return { at: +own.offset, colour: own['stop-color'].toLowerCase(), opacity: +(own['stop-opacity'] ?? 1) }
    })
    lights[attrs.id] = { tag, attrs, stops }
  }

  const read = (node, matrix, above) => {
    const { tag, attrs, kids } = node
    const own = { ...above, ...declarations(attrs.style ?? '') }
    if (attrs.fill) own.fill = attrs.fill
    if (attrs.opacity) own.opacity = attrs.opacity
    const place = times(matrix, matrixOf(attrs.transform))
    if (/Gradient$/.test(tag)) return lightOf(node)
    if (tag === 'defs') return kids.filter((kid) => /Gradient$/.test(kid.tag)).forEach(lightOf)
    if (tag === 'clipPath' || tag === 'mask') return
    const path = pathOf(node)
    if (path) {
      const [a, b, c, d, e, f] = place
      const outline = bend(cubic(path), (x, y) => [a * x + c * y + e, b * x + d * y + f])
      const fill = (own.fill ?? '#000000')
        .replace(/^#.*/, (hex) => hex.toLowerCase())
        .replace(/^#(.)(.)(.)$/, '#$1$1$2$2$3$3')
      parts.push({ i: parts.length, fill, opacity: +(own.opacity ?? 1), d: outline, box: box(outline) })
    }
    for (const kid of kids) read(kid, place, { fill: own.fill })
  }
  for (const node of readSvg(readFileSync(file, 'utf8')).kids) read(node, STILL, {})
  return { parts, lights }
}
