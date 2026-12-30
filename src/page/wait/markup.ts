export interface Tag {
  tag: string
  attributes: Map<string, string>
  children: Markup[]
}
export type Markup = Tag | string

const PIECE = /<!--[^]*?-->|<\/([\w-]+)>|<([a-z][\w-]*)((?:\s+[^\s=>/]+(?:="[^"]*")?)*)\s*\/?>|[^<]+/gi
const ATTRIBUTE = /([^\s=]+)(?:="([^"]*)")?/g
const HAS_NO_END = new Set(['img', 'input', 'br', 'hr', 'wbr', 'source', 'link', 'meta'])

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Reads what a browser or React wrote, and nothing written by hand: every tag is closed and every value quoted.
export function readMarkup(html: string): Markup[] {
  const root: Tag = { tag: '', attributes: new Map(), children: [] }
  const open = [root]
  for (const [piece, end, tag, attributes = ''] of html.matchAll(PIECE)) {
    const inside = open.at(-1) ?? root
    if (tag) {
      const read = { tag: tag.toLowerCase(), attributes: attributesIn(attributes), children: [] }
      inside.children.push(read)
      if (!HAS_NO_END.has(read.tag) && !piece.endsWith('/>')) open.push(read)
    } else if (end)
      open.length = Math.max(
        1,
        open.findLastIndex((one) => one.tag === end.toLowerCase()),
      )
    else if (!piece.startsWith('<!')) inside.children.push(piece)
  }
  return root.children
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function writeMarkup(nodes: Markup[]): string {
  return nodes
    .map((node) => {
      if (typeof node === 'string') return node
      const { tag, attributes, children } = node
      const start = `<${tag}${[...attributes].map(([name, value]) => ` ${name}="${value}"`).join('')}>`
      return HAS_NO_END.has(tag) ? start : `${start}${writeMarkup(children)}</${tag}>`
    })
    .join('')
}

const attributesIn = (text: string): Map<string, string> =>
  new Map([...text.matchAll(ATTRIBUTE)].map(([, name = '', value = '']) => [name.toLowerCase(), value]))
