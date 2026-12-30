import type { CSSProperties } from 'react'
import type { Markup, Tag } from './markup'

const RING_KEPT = ['cx', 'cy', 'r', 'stroke-width']

const LARGE = 0.3

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function circumstances(): string {
  const { documentElement } = document
  return [documentElement.lang, window.innerWidth, getComputedStyle(documentElement).fontSize].join(' ')
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function contentIn(element: Element): Element[] {
  return [element, ...element.querySelectorAll('*')].filter(
    (one) =>
      !one.parentElement?.closest('svg') &&
      (one.matches('svg') ||
        !one.childElementCount ||
        [...one.childNodes].some((node) => node instanceof Text && !!node.data.trim())),
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function figures(text: string): string {
  return text
    .replaceAll(/&#?\w+;/g, '.')
    .replaceAll(/\p{L}/gu, 'n')
    .replaceAll(/\p{N}/gu, '0')
    .replaceAll(/[^\sn0]/gu, '.')
}

export interface Part {
  tag: string
  className: string
  style: string
  html: string
  height?: number | undefined
}

export interface Look {
  version: string
  on: string
  parts: Part[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ringIn(drawing: Tag): Tag | null {
  const { attributes, children } = drawing
  const width = Number(attributes.get('viewbox')?.split(' ')[2])
  const circle = children.find(
    (node): node is Tag => isTag(node) && node.tag === 'circle' && Number(node.attributes.get('r')) > width * LARGE,
  )
  if (!circle?.attributes.has('stroke-width')) return null
  const line = new Map([...circle.attributes].filter(([name]) => RING_KEPT.includes(name)))
  const box = new Map([...attributes].filter(([name]) => ['class', 'viewbox'].includes(name)))
  return { tag: 'svg', attributes: box, children: [{ tag: 'circle', attributes: line, children: [] }] }
}

const isTag = (node: Markup): node is Tag => typeof node !== 'string'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
