import type { Markup, Tag } from './markup'

const KEPT = ['cx', 'cy', 'r', 'stroke-width']
// Of the drawing, so that the dots of a chart are none.
const LARGE = 0.3

// The ring of a drawing, whole and without its colours; null in any other drawing.
export function ringIn(drawing: Tag): Tag | null {
  const { attributes, children } = drawing
  const width = Number(attributes.get('viewbox')?.split(' ')[2])
  const circle = children.find(
    (node): node is Tag => isTag(node) && node.tag === 'circle' && Number(node.attributes.get('r')) > width * LARGE,
  )
  if (!circle?.attributes.has('stroke-width')) return null
  const line = new Map([...circle.attributes].filter(([name]) => KEPT.includes(name)))
  const box = new Map([...attributes].filter(([name]) => ['class', 'viewbox'].includes(name)))
  return { tag: 'svg', attributes: box, children: [{ tag: 'circle', attributes: line, children: [] }] }
}

const isTag = (node: Markup): node is Tag => typeof node !== 'string'
