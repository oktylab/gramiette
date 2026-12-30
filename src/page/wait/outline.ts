import { figures } from './figures'
import type { Part } from './look'
import { type Markup, readMarkup, type Tag, writeMarkup } from './markup'
import { KEPT } from './outline.const'
import { ringIn } from './ringIn'

// Further down nobody looks before the real thing is there.
const MOST_IN_A_ROW = 40
// In pixels.
const LEAST_FOR_LOGO = 80
const LOGO: Tag = { tag: 'span', attributes: new Map([['class', 'waitmark']]), children: [] }
// In a line of text, and without a class nothing but text.
const IN_TEXT = new Set(['b', 'strong', 'em', 'small', 'sub', 'sup', 'span', 'br', 'wbr'])
const PICTURES = new Set(['img', 'canvas', 'video'])
const LEFT_OUT = new Set(['script', 'style', 'template'])
// They say where a place is, and what may come later.
const ONLY_SAYS = new Set(['wait-place', 'wait-later'])
const IN_BAR = new Set(['i', 'b', 'span', 'div'])
const FIELDS = new Set(['input', 'textarea', 'select'])

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What stands in a place, waiting. It is made of the same tags with the same classes, so the stylesheets give it the same
// size: nothing is measured, and none of it is written for a certain card.
export function outline(html: string): Part[] {
  return waiting(readMarkup(html)).flatMap((node) => {
    if (typeof node === 'string') return []
    const { tag, attributes, children } = node
    const [className = '', style = ''] = ['class', 'style'].map((name) => attributes.get(name))
    return { tag, className, style, html: writeMarkup(children) }
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function waiting(nodes: Markup[]): Markup[] {
  return nodes.slice(0, MOST_IN_A_ROW).flatMap((node) => {
    if (typeof node === 'string') return node.trim() ? bar([node]) : node
    if (LEFT_OUT.has(node.tag) || hasClass(node, 'sr-only')) return []
    if (ONLY_SAYS.has(node.tag)) return waiting(node.children)
    return waitingTag(node)
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function waitingTag(node: Tag): Tag {
  const { tag, children } = node
  const copy: Tag = { tag, attributes: keptOf(node), children: [] }
  if (tag === 'svg' && hasClass(node, 'icn')) return copy
  if (tag === 'span' && children.length && children.every(isPicture)) return tile(copy, children)
  if (isRoomForPicture(node)) return { ...withClass(copy, 'wait-pic'), children: [LOGO] }
  if (tag === 'svg' || PICTURES.has(tag)) return withClass(copy, 'wait-pic')
  if (!children.length) return withClass(copy, 'wait-off')
  if (IN_BAR.has(tag) && children.every(isEmpty)) return withClass(copy, 'wait-bar')
  const ring = children.map((child) => typeof child !== 'string' && child.tag === 'svg' && ringIn(child)).find(Boolean)
  // what is written in a ring makes way for the logo
  if (ring) return { ...withClass(copy, 'wait-round'), children: [ring, LOGO] }
  if (FIELDS.has(tag)) return withClass(copy, 'wait-off')
  return { ...copy, children: isLine(node) ? [bar(children)] : waiting(children) }
}

// A small picture and the ground it lies on are one block, not a box in a box.
const tile = (ground: Tag, photos: Markup[]): Tag => ({
  ...withClass(ground, 'wait-bar'),
  children: photos.flatMap((photo) =>
    typeof photo === 'string'
      ? []
      : [withClass({ tag: photo.tag, attributes: keptOf(photo), children: [] }, 'wait-off')],
  ),
})

const isPicture = (node: Markup): boolean =>
  typeof node !== 'string' && (node.tag === 'img' || (node.tag === 'svg' && !hasClass(node, 'icn') && !ringIn(node)))

// A bar that is filled by its parts, or up to some point.
const isEmpty = (node: Markup): boolean => typeof node !== 'string' && IN_BAR.has(node.tag) && !node.children.length

const keptOf = ({ attributes }: Tag): Map<string, string> =>
  new Map([...attributes].filter(([name]) => KEPT.test(name)))

const hasClass = ({ attributes }: Tag, name: string): boolean =>
  (attributes.get('class') ?? '').split(' ').includes(name)

const withClass = (node: Tag, name: string): Tag => ({
  ...node,
  attributes: new Map(node.attributes).set('class', `${node.attributes.get('class') ?? ''} ${name}`.trim()),
})

// A box that is given its height is one for a chart, also before that is drawn. Any other that is one picture as a whole,
// such as a map with its buttons, says so with `data-picture`.
const isRoomForPicture = ({ attributes }: Tag): boolean =>
  attributes.has('data-picture') ||
  Number(/(?:^|;)\s*height:\s*(\d+)px/.exec(attributes.get('style') ?? '')?.[1] ?? 0) >= LEAST_FOR_LOGO

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Text with nothing in it but words of other sizes, which becomes one bar.
function isLine({ children }: Tag): boolean {
  return (
    children.some((node) => typeof node === 'string' && node.trim()) &&
    children.every((node) => typeof node === 'string' || (IN_TEXT.has(node.tag) && !node.attributes.has('class')))
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function bar(text: Markup[]): Tag {
  const block: Tag = { tag: 'wait-block', attributes: new Map(), children: text.map(unread) }
  // a sign before a number keeps its room, and is no bar of its own
  return text.some(saysMore) ? block : withClass(block, 'wait-off')
}

const saysMore = (node: Markup): boolean =>
  typeof node === 'string' ? /[\p{L}\p{N}]/u.test(node) : node.children.some(saysMore)

const unread = (node: Markup): Markup =>
  typeof node === 'string' ? figures(node) : { ...node, attributes: new Map(), children: node.children.map(unread) }
