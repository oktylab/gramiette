import type { Inline } from './blocks'

// In this order: the keys of studies, [text](address), `code`, **bold**, *slanted*, _slanted_.
const TOKEN =
  /\[((?:@[\w-]+)(?:\s*[;,]\s*@[\w-]+)*)\]|\[([^\]]+)\]\(([^)\s]+)\)|`([^`]+)`|\*\*([^*]+(?:\*(?!\*)[^*]+)*)\*\*|(?<![\w*])\*([^*\s][^*]*)\*(?![\w*])|(?<![\w_])_([^_\s][^_]*)_(?![\w_])/g

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function parseInline(text: string): Inline[] {
  const found = [...text.matchAll(TOKEN)]
  const ends = found.map((match) => match.index + match[0].length)
  // The words before each token, then the token.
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
