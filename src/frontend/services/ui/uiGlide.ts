import { reducedMotion } from '@/frontend/services/look/lookReducedMotion'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function uiGlide(box: HTMLElement, figures: number): void {
  if (reducedMotion() || getComputedStyle(box).justifySelf !== 'center') return
  box.animate([{ transform: `translateX(${figures * 0.5}ch)` }, { transform: 'none' }], {
    duration: 240,
    easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
  })
}
