interface Finger {
  down: (e: PointerEvent) => void
  move: (e: PointerEvent) => void
  up: (e: PointerEvent) => void
}

export interface Dragged {
  was: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function followFinger(el: EventTarget, { down, move, up }: Finger, options: AddEventListenerOptions): void {
  const steps = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: up }
  for (const [name, step] of Object.entries(steps)) {
    el.addEventListener(name, (e) => e instanceof PointerEvent && step(e), options)
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function swallowClick(el: HTMLElement, signal: AbortSignal, dragged: Dragged = { was: false }): Dragged {
  const swallow = (e: MouseEvent): void => {
    if (!dragged.was) return
    e.preventDefault()
    e.stopPropagation()
    dragged.was = false
  }
  el.addEventListener('click', swallow, { signal, capture: true })
  return dragged
}
