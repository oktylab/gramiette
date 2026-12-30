import type { CSSProperties } from 'react'

// The style of an element as it is written in a page, as React wants it.
export function styleOf(written: string): CSSProperties {
  const lines = written.split(';').flatMap((line) => {
    const at = line.indexOf(':')
    return at < 0 ? [] : [[named(line.slice(0, at).trim()), line.slice(at + 1).trim()] as const]
  })
  const style: Record<string, string> = Object.fromEntries(lines)
  return style
}

const named = (name: string): string =>
  name.startsWith('--') ? name : name.replaceAll(/-(\w)/g, (_, letter: string) => letter.toUpperCase())
