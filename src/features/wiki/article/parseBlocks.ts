import type { WikiRef } from '@/components/wiki/wikiFile'
import { plainText } from '@/domain/text'
import { Lines } from './Lines'

const HEADING = /^(#{1,4})\s+(.*)$/

const TABLE_RULE = /^\|?\s*:?-{2,}/

const LIST_ITEM = /^(?:[-*]|\d+[.)])\s+(.*)$/

const QUOTE = /^\s*>\s?/

const OTHER_BLOCK = /^(#{1,4}\s|[-*]\s|\d+[.)]\s|\||>)/

const TOKEN =
  /\[((?:@[\w-]+)(?:\s*[;,]\s*@[\w-]+)*)\]|\[([^\]]+)\]\(([^)\s]+)\)|`([^`]+)`|\*\*([^*]+(?:\*(?!\*)[^*]+)*)\*\*|(?<![\w*])\*([^*\s][^*]*)\*(?![\w*])|(?<![\w_])_([^_\s][^_]*)_(?![\w_])/g

export type Inline =
  | { kind: 'text' | 'code'; text: string }
  | { kind: 'strong' | 'em'; parts: Inline[] }
  | { kind: 'link'; href: string; parts: Inline[] }
  | { kind: 'cite'; keys: string[] }

export interface TableBlock {
  kind: 'table'
  head: Inline[][]
  rows: Inline[][][]
}

export type Block =
  | { kind: 'heading'; isSmall: boolean; id: string; parts: Inline[] }
  | { kind: 'paragraph' | 'quote'; parts: Inline[] }
  | { kind: 'list'; ordered: boolean; items: Inline[][] }
  | TableBlock

export interface Citations {
  refs: Record<string, WikiRef>
  keys: string[]
  onOpen: (source: WikiRef) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function plainWords(parts: Inline[]): string {
  return parts
    .map((part) => {
      if ('text' in part) return part.text
      return 'parts' in part ? plainWords(part.parts) : ''
    })
    .join('')
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function citedKeys(blocks: Block[]): string[] {
  return [...new Set(blocks.flatMap(partsOf).flatMap(keysOf))]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function partsOf(block: Block): Inline[] {
  if (block.kind === 'list') return block.items.flat()
  return block.kind === 'table' ? [block.head, ...block.rows].flat(2) : block.parts
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function keysOf(part: Inline): string[] {
  if (part.kind === 'cite') return part.keys
  return 'parts' in part ? part.parts.flatMap(keysOf) : []
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function parseInline(text: string): Inline[] {
  const found = [...text.matchAll(TOKEN)]
  const ends = found.map((match) => match.index + match[0].length)
  const parts = found.flatMap((match, i) => [...wordsOf(text.slice(ends[i - 1] ?? 0, match.index)), tokenOf(match)])
  return [...parts, ...wordsOf(text.slice(ends.at(-1) ?? 0))]
}

const wordsOf = (text: string): Inline[] => (text ? [{ kind: 'text', text }] : [])

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function tokenOf([, cited, label, href, code, strong, star, underline]: RegExpExecArray): Inline {
  if (cited) return { kind: 'cite', keys: cited.split(/[;,]/).map((key) => key.trim().slice(1)) }
  if (label && href) return { kind: 'link', href, parts: parseInline(label) }
  if (code) return { kind: 'code', text: code }
  if (strong) return { kind: 'strong', parts: parseInline(strong) }
  return { kind: 'em', parts: parseInline(star ?? underline ?? '') }
}
