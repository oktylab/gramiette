import { plainText } from '@/domain/plainText'
import { type Block, type Inline, plainWords } from './blocks'
import { Lines } from './Lines'
import { parseInline } from './parseInline'

const HEADING = /^(#{1,4})\s+(.*)$/
const TABLE_RULE = /^\|?\s*:?-{2,}/
const LIST_ITEM = /^(?:[-*]|\d+[.)])\s+(.*)$/
const QUOTE = /^\s*>\s?/
// A line that ends the paragraph before it.
const OTHER_BLOCK = /^(#{1,4}\s|[-*]\s|\d+[.)]\s|\||>)/

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The little Markdown the wiki is written in; the README beside its pages lists what it may hold.
export function parseBlocks(markdown: string): Block[] {
  const lines = new Lines(markdown)
  const blocks: Block[] = []
  while (!lines.isOver) {
    if (lines.peek()) blocks.push(nextBlock(lines))
    else lines.take()
  }
  return blocks
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function nextBlock(lines: Lines): Block {
  const line = lines.peek()
  const [, marks, title] = HEADING.exec(line) ?? []
  if (marks && title !== undefined) {
    lines.take()
    return heading(marks.length, parseInline(title))
  }
  if (line.startsWith('|') && TABLE_RULE.test(lines.peek(1))) return table(lines)
  if (/^([-*]|\d+[.)])\s/.test(line)) return list(lines)
  if (line.startsWith('>')) {
    const quoted = lines.takeWhile((next) => QUOTE.test(next)).map((next) => next.replace(QUOTE, ''))
    return { kind: 'quote', parts: parseInline(quoted.join(' ')) }
  }
  const first = lines.take()
  const rest = lines.takeWhile((next) => next.trim() !== '' && !OTHER_BLOCK.test(next.trim()))
  return { kind: 'paragraph', parts: parseInline([first, ...rest].map((next) => next.trim()).join(' ')) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function heading(marks: number, parts: Inline[]): Block {
  const id = plainText(plainWords(parts))
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  return { kind: 'heading', isSmall: marks > 2, id, parts }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function table(lines: Lines): Block {
  const head = cells(lines.take())
  lines.take()
  return { kind: 'table', head, rows: lines.takeWhile((line) => line.trim().startsWith('|')).map(cells) }
}

const cells = (line: string): Inline[][] =>
  line
    .trim()
    .replace(/^\||\|$/g, '')
    .split(/(?<!\\)\|/)
    .map((cell) => parseInline(cell.trim().replaceAll('\\|', '|')))

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// An indented line that is no item goes on with the one before it.
function list(lines: Lines): Block {
  const ordered = /^\d/.test(lines.peek())
  const items: string[] = []
  const taken = lines.takeWhile((line) => LIST_ITEM.test(line.trim()) || (line.trim() !== '' && /^\s/.test(line)))
  for (const line of taken.map((each) => each.trim())) {
    const item = LIST_ITEM.exec(line)?.[1]
    if (item === undefined) items.push([items.pop(), line].join(' '))
    else items.push(item)
  }
  return { kind: 'list', ordered, items: items.map(parseInline) }
}
