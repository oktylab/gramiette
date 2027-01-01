import { LOG_PAGE } from '@/frontend/config/log'
import { log } from '@/shared/core/Log'
import { logTouched } from './logTouched'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function logTouches(page: Document): void {
  let down: PointerEvent | null = null
  const hear = (names: string, work: (event: Event) => void): void => {
    const workOutside = (event: Event): void => {
      if (!(event.target instanceof Element && event.target.closest('[data-log-panel]'))) work(event)
    }
    for (const name of names.split(' ')) page.addEventListener(name, workOutside, { capture: true, passive: true })
  }
  const moved = (event: Event): void => {
    if (!down || !(event instanceof PointerEvent)) return
    const by = [event.clientX - down.clientX, event.clientY - down.clientY].map(Math.round)
    const isScroll = event.type === 'pointercancel'
    if (isScroll || Math.hypot(...by) > LOG_PAGE.movedPx)
      log.note('touch', `${isScroll ? 'scroll' : 'drag'} ${logTouched(down.target)}`, {
        ...(!isScroll && { by }),
        ms: Math.round(event.timeStamp - down.timeStamp),
      })
    down = null
  }
  hear('pointerdown', (event) => {
    log.touch()
    if (event instanceof PointerEvent && event.isPrimary) down = event
  })
  hear('pointerup pointercancel', moved)
  hear('click', (event) => {
    if (!(event instanceof MouseEvent)) return
    log.note('touch', `tap ${logTouched(event.target)}`, { place: [event.clientX, event.clientY].map(Math.round) })
  })
  hear('change', ({ target }) => log.note('touch', `typed ${logTouched(target)}`))
  hear('focusin', ({ target }) => {
    if (target instanceof HTMLElement && /dialog/.test(target.getAttribute('role') ?? ''))
      log.note('screen', `sheet ${logTouched(target)}`)
  })
}
