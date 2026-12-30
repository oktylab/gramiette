import type { Part } from '../../../src/page/wait/look'
import { type Markup, readMarkup, writeMarkup } from '../../../src/page/wait/markup'
import { outline } from '../../../src/page/wait/outline'

// The look of every place with a name on a page.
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
