import type { FragmentInstance } from 'react'
import { APP } from '@/config/app'
import { circumstances } from './circumstances'
import { contentIn } from './contentIn'
import { fadeIn } from './fade'
import { looks } from './looks'
import { outline } from './outline'

// Not while it still moves or grows.
const REST_MS = 500

// Keeps the look of what is in here, again whenever its size changes. Answers what ends it.
export function learnLook(inside: FragmentInstance, name: string | null, isSoft: boolean): () => void {
  const elements = new Set<HTMLElement>()
  let isFirst = isSoft
  let rest = 0

  function learn(): void {
    if (name === null) return
    const parts = [...elements].filter((element) => element.isConnected && element.offsetHeight > 0)
    // what waits itself has no look yet
    if (parts.some((element) => element.querySelector('[data-ghost]'))) return later()
    parts.sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
    const learnt = parts.flatMap((element) => {
      const height = Math.round(element.getBoundingClientRect().height * 100) / 100
      return outline(element.outerHTML).map((part) => ({ ...part, height }))
    })
    looks.keep(name, { version: APP.version, on: circumstances(), parts: learnt })
  }
  function later(): void {
    clearTimeout(rest)
    rest = window.setTimeout(learn, REST_MS)
  }

  // It tells the elements before they are painted for the first time, so they can start to appear.
  const sizes = new ResizeObserver((entries) => {
    for (const { target } of entries) {
      if (!(target instanceof HTMLElement)) continue
      if (isFirst && !elements.has(target)) fadeIn(contentIn(target))
      elements.add(target)
    }
    isFirst = false
    later()
  })
  inside.observeUsing(sizes)
  later()
  return () => {
    clearTimeout(rest)
    sizes.disconnect()
  }
}
