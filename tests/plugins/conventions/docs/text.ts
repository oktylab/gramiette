import { exists, read } from '../tree'

export interface Line {
  at: string
  number: number
  text: string
}

export interface Doc {
  file: string
  lines: Line[]
}

const NEXT_BLOCK = /<!-- BEGIN:nextjs-agent-rules -->[\s\S]*?<!-- END:nextjs-agent-rules -->/

const PATTERN = /[\s*{}<>:$[\]]/

const ROW = /^\|(.+)\|$/

export const isDivider = (text: string): boolean => /^\|[\s:|-]+\|$/.test(text)

export const isRow = (text: string): boolean => ROW.test(text)

export const cellsOf = (text: string): string[] => (ROW.exec(text)?.[1] ?? '').split('|').map((cell) => cell.trim())

export const ticked = (text: string): string[] => [...text.matchAll(/`([^`]+)`/g)].map((match) => match[1] ?? '')

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function docOf(root: string, file: string): Doc {
  const text = read(root, file).replace(NEXT_BLOCK, (block) => block.replace(/.+/g, ''))
  const lines = text.trimEnd().split('\n')
  return { file, lines: lines.map((one, i) => ({ at: `${file}:${i + 1}`, number: i + 1, text: one.trimEnd() })) }
}

export const bodyOf = ({ lines }: Doc): Line[] => lines.slice(1).filter(({ text }) => text)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function proseOf(lines: Line[]): Line[] {
  let isCode = false
  return lines.filter(({ text }) => {
    const isFence = text.startsWith('```')
    if (isFence) isCode = !isCode
    return !isCode && !isFence
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function isGone(root: string, path: string): boolean {
  return !exists(root, path.replace(/\/$/, ''))
}

export const isPath = (token: string): boolean =>
  (token.includes('/') || token.endsWith('.md')) && !/^(\/|https?:|\.\.\/|@)/.test(token) && !PATTERN.test(token)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function goneIn(root: string, { at, text }: Line): string[] {
  const gone = ticked(text).filter((token) => isPath(token) && isGone(root, token))
  return gone.map((token) => `${at}: \`${token}\` does not exist: name what is there now`)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function isDate(text: string): boolean {
  const [day = ''] = /\d{4}-\d{2}-\d{2}/.exec(text) ?? []
  const date = new Date(`${day}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(day)
}
