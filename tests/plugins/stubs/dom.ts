import { Window } from 'happy-dom'
import { act, type ReactElement } from 'react'
import { createRoot } from 'react-dom/client'
import { onTestFinished, vi } from 'vitest'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface StubbedDom {
  draw: (page: ReactElement) => void
  press: (key: string, more?: KeyboardEventInit) => void
  text: () => string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function stubDom(): StubbedDom {
  const window = new Window({ settings: { device: { prefersReducedMotion: 'reduce' } } })
  vi.stubGlobal('window', window)
  for (const name of ['document', 'Element', 'HTMLElement', 'HTMLInputElement', 'KeyboardEvent'])
    vi.stubGlobal(name, Reflect.get(window, name))
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  const place = document.body.appendChild(document.createElement('div'))
  const root = createRoot(place)
  onTestFinished(() => act(() => root.unmount()))
  return {
    draw(page) {
      act(() => root.render(page))
    },
    press(key, more) {
      act(() => {
        const held = document.activeElement ?? document
        held.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...more }))
      })
    },
    text: () => place.innerText,
  }
}
