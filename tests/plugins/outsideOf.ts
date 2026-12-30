import { type Markup, readMarkup, writeMarkup } from '@/page/wait/markup'

// What React writes for itself, and what may come later because it moves nothing.
const LEFT_OUT = new Set(['template', 'link', 'wait-later'])

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What a page shows beside its places: the same before and after the answers, or something moves.
export function outsideOf(html: string): string {
  return writeMarkup(outside(readMarkup(html)))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function outside(nodes: Markup[]): Markup[] {
  return nodes.flatMap((node) => {
    if (typeof node === 'string') return node
    const { tag, attributes, children } = node
    if (LEFT_OUT.has(tag) || attributes.has('data-ghost')) return []
    if (tag === 'wait-place') return attributes.has('name') || attributes.has('data-copy') ? [] : outside(children)
    return { ...node, children: outside(children) }
  })
}
