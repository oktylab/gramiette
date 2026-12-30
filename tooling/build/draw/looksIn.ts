import { type Markup, readMarkup, writeMarkup } from '../../../src/page/wait/markup'
import { outline } from '../../../src/page/wait/outline'
import type { Part } from '../../../src/page/wait/shapes'

export function looksIn(html: string): Map<string, Part[]> {
  const looks = new Map<string, Part[]>()
  function visit(nodes: Markup[]): void {
    for (const node of nodes) {
      if (typeof node === 'string') continue
      const name = node.tag === 'wait-place' && node.attributes.get('name')
      if (name) looks.set(name, outline(writeMarkup(node.children)))
      visit(node.children)
    }
  }
  visit(readMarkup(html))
  return looks
}
